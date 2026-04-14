from __future__ import annotations

import asyncio
import os
import time
import traceback
import uuid
from pathlib import Path

import torch
from fastapi import APIRouter, File, HTTPException, UploadFile

from core.metric_queue import broker
from core.schemas import TrainRequest
from core.system_metrics import SystemMetricsCollector
from storage.run_store import RunStore
from training.data_processor import DataProcessor
from training.trainer import Trainer, TrainingConfig

router = APIRouter(prefix="/api")

BASE_DIR = Path(__file__).resolve().parent.parent
UPLOADS_DIR = BASE_DIR / "uploads"
UPLOADS_DIR.mkdir(exist_ok=True)


# ----- Upload / sample datasets -----

@router.post("/upload")
async def upload_csv(file: UploadFile = File(...)) -> dict:
    if not file.filename or not file.filename.lower().endswith(".csv"):
        raise HTTPException(status_code=400, detail="Only .csv files are accepted.")

    dataset_id = uuid.uuid4().hex[:12]
    dest = UPLOADS_DIR / f"{dataset_id}.csv"

    contents = await file.read()
    if not contents:
        raise HTTPException(status_code=400, detail="Uploaded file is empty.")

    with open(dest, "wb") as f:
        f.write(contents)

    try:
        df = DataProcessor().read_csv(str(dest))
        summary = DataProcessor().summarize(df)
    except ValueError as e:
        os.remove(dest)
        raise HTTPException(status_code=400, detail=str(e)) from e

    return {"dataset_id": dataset_id, "filename": file.filename, **summary}


@router.get("/sample_datasets")
async def list_sample_datasets() -> dict:
    samples_dir = BASE_DIR / "sample_datasets"
    if not samples_dir.exists():
        return {"datasets": []}
    datasets = [{"name": p.stem, "filename": p.name} for p in sorted(samples_dir.glob("*.csv"))]
    return {"datasets": datasets}


@router.post("/sample_datasets/{name}/load")
async def load_sample_dataset(name: str) -> dict:
    samples_dir = BASE_DIR / "sample_datasets"
    src = samples_dir / f"{name}.csv"
    if not src.exists():
        raise HTTPException(status_code=404, detail=f"Sample dataset '{name}' not found.")

    dataset_id = uuid.uuid4().hex[:12]
    dest = UPLOADS_DIR / f"{dataset_id}.csv"
    dest.write_bytes(src.read_bytes())

    df = DataProcessor().read_csv(str(dest))
    summary = DataProcessor().summarize(df)
    return {"dataset_id": dataset_id, "filename": src.name, **summary}


# ----- Built-in training -----

async def _run_training(run_id: str, req: TrainRequest, csv_path: Path, dataset_filename: str) -> None:
    sysmon = SystemMetricsCollector(broker, run_id, interval=5.0)
    sysmon.start()
    try:
        dp = DataProcessor()
        data = dp.process(
            str(csv_path),
            target_column=req.target_column,
            batch_size=req.hyperparams.batch_size,
            task_type=req.task_type,
        )

        # Update the run record with the now-known schema info
        run = RunStore.get_run(run_id) or {}
        run["task_type"] = data.task_type
        run["feature_names"] = data.feature_names
        run["class_names"] = data.class_names
        run["status"] = "running"
        RunStore.save_run(run)

        cfg = TrainingConfig(
            model_type=req.model_type,
            learning_rate=req.hyperparams.learning_rate,
            epochs=req.hyperparams.epochs,
            batch_size=req.hyperparams.batch_size,
            hidden_sizes=req.hyperparams.hidden_sizes,
            dropout=req.hyperparams.dropout,
            n_filters=req.hyperparams.n_filters,
            kernel_size=req.hyperparams.kernel_size,
        )

        trainer = Trainer(broker)
        start = time.time()
        model, history = await trainer.train(run_id, cfg, data)
        elapsed = time.time() - start

        torch.save(model.state_dict(), RunStore.model_path(run_id))

        # Persist final state
        run = RunStore.get_run(run_id) or {}
        run["history"] = history
        run["final_metrics"] = history[-1] if history else {}
        run["training_time_seconds"] = elapsed
        run["status"] = "complete"
        run["completed_at"] = time.time()
        RunStore.save_run(run)
    except Exception as e:
        tb = traceback.format_exc()
        await broker.publish(run_id, {"type": "error", "message": str(e), "traceback": tb})
        RunStore.update_status(run_id, "error", error=str(e))
    finally:
        await sysmon.stop()


@router.post("/train")
async def start_training(req: TrainRequest) -> dict:
    csv_path = UPLOADS_DIR / f"{req.dataset_id}.csv"
    if not csv_path.exists():
        raise HTTPException(status_code=404, detail=f"Dataset '{req.dataset_id}' not found. Upload first.")

    if req.model_type not in ("mlp", "tabular_cnn", "logistic_regression"):
        raise HTTPException(status_code=400, detail=f"Unknown model_type: {req.model_type}")

    run_id = RunStore.new_run_id()
    RunStore.create(
        run_id=run_id,
        name=csv_path.name,
        source="builtin",
        framework="pytorch",
        model_type=req.model_type,
        task_type=req.task_type,
        config={
            "model_type": req.model_type,
            "target_column": req.target_column,
            **req.hyperparams.model_dump(),
        },
        dataset_filename=csv_path.name,
    )

    asyncio.create_task(_run_training(run_id, req, csv_path, dataset_filename=csv_path.name))
    return {"run_id": run_id}
