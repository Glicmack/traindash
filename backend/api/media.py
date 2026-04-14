from __future__ import annotations

from dataclasses import asdict

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse

from core.auth import require_run_auth
from core.media_store import (
    ALLOWED_IMAGE_CT,
    ALLOWED_VIDEO_CT,
    MAX_IMAGE_BYTES,
    MAX_VIDEO_BYTES,
    MediaStore,
)
from core.metric_queue import broker
from storage.run_store import RunStore

router = APIRouter()


def _run_id_dep(run_id: str, request: Request) -> str:
    require_run_auth(request, run_id)
    return run_id


# ---- Upload (requires auth) ----
@router.post("/api/external/{run_id}/media")
async def upload_media(
    run_id: str,
    step: int = Form(...),
    tag: str = Form(...),
    media_type: str = Form(...),
    caption: str | None = Form(None),
    file: UploadFile = File(...),
    _: str = Depends(_run_id_dep),
) -> dict:
    if media_type not in ("image", "video"):
        raise HTTPException(status_code=400, detail="media_type must be 'image' or 'video'.")
    content_type = (file.content_type or "").lower()
    if media_type == "image" and content_type not in ALLOWED_IMAGE_CT:
        raise HTTPException(status_code=400, detail=f"Unsupported image content-type: {content_type}")
    if media_type == "video" and content_type not in ALLOWED_VIDEO_CT:
        raise HTTPException(status_code=400, detail=f"Unsupported video content-type: {content_type}")

    max_bytes = MAX_IMAGE_BYTES if media_type == "image" else MAX_VIDEO_BYTES
    raw = await file.read(max_bytes + 1)
    if len(raw) == 0:
        raise HTTPException(status_code=400, detail="Empty file.")
    if len(raw) > max_bytes:
        raise HTTPException(status_code=413, detail=f"File too large (> {max_bytes} bytes).")

    try:
        if media_type == "image":
            item = MediaStore.save_image(run_id, step, tag, raw, caption=caption)
        else:
            item = MediaStore.save_video(run_id, step, tag, raw, caption=caption)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e

    RunStore.add_media_tag(run_id, tag)
    await broker.publish(run_id, {
        "type": "media_update",
        "step": int(step),
        "tag": tag,
        "media_type": media_type,
        "count": 1,
    })

    return {"ok": True, "url": item.url, "filename": item.filename}


# ---- Listing (no auth — public read, same as /runs/{id}) ----
@router.get("/api/runs/{run_id}/media")
async def list_media(run_id: str, step: int | None = None, tag: str | None = None) -> dict:
    if RunStore.get_run(run_id) is None:
        raise HTTPException(status_code=404, detail="Run not found")
    items = MediaStore.list(run_id, step=step, tag=tag)
    return {"items": [asdict(i) for i in items]}


# ---- File serving ----
@router.get("/api/runs/{run_id}/media/file/{step}/{tag}/{filename}")
async def serve_media(run_id: str, step: str, tag: str, filename: str):
    try:
        step_int = int(step)
    except ValueError:
        raise HTTPException(status_code=400, detail="invalid step")
    path = MediaStore.resolve(run_id, step_int, tag, filename)
    if path is None:
        raise HTTPException(status_code=404, detail="media not found")
    media_type = "image/png" if path.suffix.lower() == ".png" else ("video/mp4" if path.suffix.lower() == ".mp4" else "application/octet-stream")
    return FileResponse(path, media_type=media_type, filename=filename)
