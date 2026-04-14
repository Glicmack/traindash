from __future__ import annotations

from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse

from storage.run_store import RunStore

router = APIRouter(prefix="/api")


@router.get("/runs")
async def list_runs() -> dict:
    return {"runs": RunStore.list_runs()}


@router.get("/runs/{run_id}")
async def get_run(run_id: str) -> dict:
    run = RunStore.get_run(run_id)
    if run is None:
        raise HTTPException(status_code=404, detail="Run not found")
    # don't leak the api_key_hash to the world
    safe = {k: v for k, v in run.items() if k != "api_key_hash"}
    return safe


@router.get("/runs/{run_id}/model")
async def download_model(run_id: str):
    path = RunStore.model_path(run_id)
    if not path.exists():
        raise HTTPException(status_code=404, detail="Model file not found")
    return FileResponse(path, media_type="application/octet-stream", filename=f"{run_id}.pt")


@router.delete("/runs/{run_id}")
async def delete_run(run_id: str) -> dict:
    ok = RunStore.delete_run(run_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Run not found")
    return {"deleted": run_id}
