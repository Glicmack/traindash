from __future__ import annotations

import time
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Request, UploadFile

from core.auth import generate_api_key, hash_key, require_run_auth
from core.metric_queue import broker
from core.schemas import (
    CompleteRequest,
    CreateExternalRunRequest,
    CreateExternalRunResponse,
    ErrorRequest,
    MetricPoint,
)
from storage.run_store import RunStore

router = APIRouter(prefix="/api/external")

BASE_DIR = Path(__file__).resolve().parent.parent


@router.post("/create", response_model=CreateExternalRunResponse)
async def create_external_run(req: CreateExternalRunRequest, request: Request) -> CreateExternalRunResponse:
    run_id = RunStore.new_run_id()
    api_key = generate_api_key()

    RunStore.create(
        run_id=run_id,
        name=req.name,
        source="external",
        framework=req.framework,
        task_type=req.task_type,
        api_key_hash=hash_key(api_key),
        tags=req.tags,
        description=req.description or "",
    )

    base_http = str(request.base_url).rstrip("/")
    base_ws = base_http.replace("http", "ws", 1)
    return CreateExternalRunResponse(
        run_id=run_id,
        api_key=api_key,
        dashboard_url=f"{base_http}/dashboard/{run_id}",  # frontend route
        websocket_url=f"{base_ws}/ws/dashboard/{run_id}",
    )


def _run_id_dep(run_id: str, request: Request) -> str:
    require_run_auth(request, run_id)
    return run_id


@router.post("/{run_id}/metric")
async def push_metric(
    run_id: str,
    metric: MetricPoint,
    _: str = Depends(_run_id_dep),
) -> dict:
    msg = metric.model_dump(exclude_none=True)
    if "timestamp" not in msg:
        msg["timestamp"] = time.time()
    await broker.publish(run_id, msg)
    RunStore.append_metric(run_id, msg)
    return {"ok": True, "step": metric.step}


@router.post("/{run_id}/complete")
async def complete_run(
    run_id: str,
    body: CompleteRequest,
    _: str = Depends(_run_id_dep),
) -> dict:
    await broker.publish(run_id, {
        "type": "training_complete",
        "summary": body.summary,
        "final_metrics": body.final_metrics,
    })
    RunStore.update_status(run_id, "complete", final_metrics=body.final_metrics, summary=body.summary)
    return {"ok": True}


@router.post("/{run_id}/error")
async def error_run(
    run_id: str,
    body: ErrorRequest,
    _: str = Depends(_run_id_dep),
) -> dict:
    await broker.publish(run_id, {"type": "error", "message": body.message})
    RunStore.update_status(run_id, "error", error=body.message)
    return {"ok": True}


@router.post("/{run_id}/system")
async def push_system_metrics(
    run_id: str,
    body: dict,
    _: str = Depends(_run_id_dep),
) -> dict:
    """Receive system metrics from a client (SDK-side collector)."""
    msg = dict(body or {})
    msg["type"] = "system_metrics"
    await broker.publish(run_id, msg, ephemeral=True)
    return {"ok": True}


@router.put("/{run_id}/model")
async def upload_model(
    run_id: str,
    file: UploadFile = File(...),
    _: str = Depends(_run_id_dep),
) -> dict:
    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Empty file")
    path = RunStore.model_path(run_id)
    with open(path, "wb") as f:
        f.write(contents)
    return {"ok": True, "size": len(contents)}
