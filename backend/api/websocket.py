from __future__ import annotations

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from core.metric_queue import broker
from storage.run_store import RunStore

router = APIRouter()


@router.websocket("/ws/dashboard/{run_id}")
async def ws_dashboard(websocket: WebSocket, run_id: str) -> None:
    await websocket.accept()

    # Hydrate broker from disk if this run is older than the current process.
    if not broker.has_run(run_id):
        run = RunStore.get_run(run_id)
        if run:
            broker.hydrate(run_id, run.get("history", []))

    queue, snapshot = await broker.subscribe(run_id)

    try:
        # Send a meta packet so the client knows the run exists + its current status.
        run = RunStore.get_run(run_id)
        if run:
            await websocket.send_json({
                "type": "run_meta",
                "run_id": run_id,
                "name": run.get("name"),
                "source": run.get("source"),
                "framework": run.get("framework"),
                "task_type": run.get("task_type"),
                "status": run.get("status"),
                "feature_names": run.get("feature_names", []),
                "class_names": run.get("class_names", []),
                "created_at": run.get("created_at"),
                "media_tags": run.get("media_tags", []),
            })

        for msg in snapshot:
            await websocket.send_json(msg)

        while True:
            msg = await queue.get()
            if msg is None:
                break
            await websocket.send_json(msg)
    except WebSocketDisconnect:
        pass
    finally:
        await broker.unsubscribe(run_id, queue)
        try:
            await websocket.close()
        except Exception:
            pass
