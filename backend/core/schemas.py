from __future__ import annotations

from typing import Any, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class _Base(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

# ---------- Universal metric schema (used by both built-in and external) ----------

class MetricPoint(BaseModel):
    step: int
    total_steps: Optional[int] = None
    train_loss: Optional[float] = None
    val_loss: Optional[float] = None
    train_accuracy: Optional[float] = None
    val_accuracy: Optional[float] = None
    learning_rate: Optional[float] = None
    confusion_matrix: Optional[list[list[int]]] = None
    feature_importance: Optional[dict[str, float]] = None
    predictions_vs_actual: Optional[dict[str, list[float]]] = None
    custom_metrics: Optional[dict[str, float]] = None
    timestamp: Optional[float] = None


# ---------- External run lifecycle ----------

Framework = Literal["pytorch", "tensorflow", "jax", "sklearn", "huggingface", "other"]
TaskType = Literal["classification", "regression", "generation", "rl", "other"]
RunSource = Literal["builtin", "external"]
RunStatus = Literal["waiting", "running", "complete", "error"]


class CreateExternalRunRequest(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    description: Optional[str] = ""
    framework: Framework = "other"
    task_type: TaskType = "other"
    tags: list[str] = Field(default_factory=list)


class CreateExternalRunResponse(BaseModel):
    run_id: str
    api_key: str
    dashboard_url: str
    websocket_url: str


class CompleteRequest(BaseModel):
    summary: str = ""
    final_metrics: dict[str, Any] = Field(default_factory=dict)


class ErrorRequest(BaseModel):
    message: str


# ---------- Built-in training ----------

class Hyperparams(BaseModel):
    learning_rate: float = Field(default=1e-3, gt=0, le=1.0)
    epochs: int = Field(default=50, ge=1, le=1000)
    batch_size: int = Field(default=32, ge=1, le=1024)
    hidden_sizes: list[int] = Field(default_factory=lambda: [64, 32])
    dropout: float = Field(default=0.2, ge=0.0, le=0.9)
    n_filters: int = Field(default=16, ge=1, le=128)
    kernel_size: int = Field(default=3, ge=1, le=9)


class TrainRequest(_Base):
    dataset_id: str
    target_column: str
    model_type: Literal["mlp", "tabular_cnn", "logistic_regression"]
    task_type: Optional[TaskType] = None  # auto-detect if None
    hyperparams: Hyperparams = Field(default_factory=Hyperparams)


# ---------- Run records (what RunStore returns) ----------

class RunSummary(_Base):
    run_id: str
    name: str
    source: RunSource
    framework: Optional[str] = None
    task_type: Optional[str] = None
    status: RunStatus
    created_at: float
    completed_at: Optional[float] = None
    epochs: int = 0
    final_train_loss: Optional[float] = None
    final_val_loss: Optional[float] = None
    final_val_accuracy: Optional[float] = None
    final_r2: Optional[float] = None
    has_model: bool = False
    tags: list[str] = Field(default_factory=list)
    dataset_filename: Optional[str] = None
    model_type: Optional[str] = None
