from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from api.external import router as external_router
from api.media import router as media_router
from api.routes import router as builtin_router
from api.runs import router as runs_router
from api.websocket import router as ws_router

app = FastAPI(title="TrainDash", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(builtin_router)
app.include_router(external_router)
app.include_router(runs_router)
app.include_router(ws_router)
app.include_router(media_router)


@app.get("/")
async def root() -> dict:
    return {"name": "TrainDash", "version": "2.0.0", "status": "ok"}


@app.get("/health")
async def health() -> dict:
    return {"status": "healthy"}
