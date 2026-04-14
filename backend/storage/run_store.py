from __future__ import annotations

import json
import time
import uuid
from pathlib import Path
from typing import Any, Optional

BASE_DIR = Path(__file__).resolve().parent.parent
RUNS_DIR = BASE_DIR / "runs"
MODELS_DIR = BASE_DIR / "models"
RUNS_DIR.mkdir(exist_ok=True)
MODELS_DIR.mkdir(exist_ok=True)


class RunStore:
    @staticmethod
    def new_run_id() -> str:
        return f"run_{uuid.uuid4().hex[:10]}"

    @staticmethod
    def _path(run_id: str) -> Path:
        return RUNS_DIR / f"{run_id}.json"

    @staticmethod
    def create(
        run_id: str,
        name: str,
        source: str,                       # 'builtin' | 'external'
        framework: Optional[str] = None,
        task_type: Optional[str] = None,
        model_type: Optional[str] = None,
        config: Optional[dict[str, Any]] = None,
        dataset_filename: Optional[str] = None,
        feature_names: Optional[list[str]] = None,
        class_names: Optional[list[str]] = None,
        api_key_hash: Optional[str] = None,
        tags: Optional[list[str]] = None,
        description: str = "",
    ) -> dict[str, Any]:
        record = {
            "run_id": run_id,
            "name": name,
            "source": source,
            "framework": framework,
            "task_type": task_type,
            "model_type": model_type,
            "status": "waiting",
            "created_at": time.time(),
            "completed_at": None,
            "config": config or {},
            "dataset_filename": dataset_filename,
            "feature_names": feature_names or [],
            "class_names": class_names or [],
            "api_key_hash": api_key_hash,
            "tags": tags or [],
            "description": description,
            "history": [],
            "final_metrics": {},
            "training_time_seconds": None,
            "error": None,
            "media_tags": [],
        }
        with open(RunStore._path(run_id), "w", encoding="utf-8") as f:
            json.dump(record, f, default=str)
        return record

    @staticmethod
    def get_run(run_id: str) -> Optional[dict[str, Any]]:
        path = RunStore._path(run_id)
        if not path.exists():
            return None
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)

    @staticmethod
    def save_run(record: dict[str, Any]) -> None:
        path = RunStore._path(record["run_id"])
        with open(path, "w", encoding="utf-8") as f:
            json.dump(record, f, default=str)

    @staticmethod
    def add_media_tag(run_id: str, tag: str) -> None:
        run = RunStore.get_run(run_id)
        if run is None:
            return
        tags = run.get("media_tags") or []
        if tag not in tags:
            tags.append(tag)
            run["media_tags"] = tags
            RunStore.save_run(run)

    @staticmethod
    def append_metric(run_id: str, metric: dict[str, Any]) -> None:
        run = RunStore.get_run(run_id)
        if run is None:
            return
        run["history"].append(metric)
        if run["status"] == "waiting":
            run["status"] = "running"
        RunStore.save_run(run)

    @staticmethod
    def update_status(run_id: str, status: str, **extras) -> None:
        run = RunStore.get_run(run_id)
        if run is None:
            return
        run["status"] = status
        if status in ("complete", "error"):
            run["completed_at"] = time.time()
        for k, v in extras.items():
            run[k] = v
        RunStore.save_run(run)

    @staticmethod
    def list_runs() -> list[dict[str, Any]]:
        runs = []
        for p in sorted(RUNS_DIR.glob("run_*.json"), key=lambda x: x.stat().st_mtime, reverse=True):
            try:
                with open(p, "r", encoding="utf-8") as f:
                    r = json.load(f)
            except Exception:
                continue

            history = r.get("history", [])
            last = history[-1] if history else {}

            runs.append({
                "run_id": r.get("run_id"),
                "name": r.get("name") or r.get("dataset_filename") or r.get("run_id"),
                "source": r.get("source", "builtin"),
                "framework": r.get("framework"),
                "task_type": r.get("task_type"),
                "model_type": r.get("model_type") or r.get("config", {}).get("model_type"),
                "status": r.get("status", "complete"),
                "created_at": r.get("created_at"),
                "completed_at": r.get("completed_at"),
                "epochs": len(history),
                "final_train_loss": last.get("train_loss"),
                "final_val_loss": last.get("val_loss"),
                "final_val_accuracy": last.get("val_accuracy"),
                "final_r2": (last.get("custom_metrics") or {}).get("r2"),
                "has_model": RunStore.model_path(r["run_id"]).exists() if r.get("run_id") else False,
                "tags": r.get("tags", []),
                "dataset_filename": r.get("dataset_filename"),
                "training_time_seconds": r.get("training_time_seconds"),
            })
        return runs

    @staticmethod
    def delete_run(run_id: str) -> bool:
        run_path = RunStore._path(run_id)
        model_path = MODELS_DIR / f"{run_id}.pt"
        existed = run_path.exists()
        if run_path.exists():
            run_path.unlink()
        if model_path.exists():
            model_path.unlink()
        return existed

    @staticmethod
    def model_path(run_id: str) -> Path:
        return MODELS_DIR / f"{run_id}.pt"
