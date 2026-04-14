from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass, field
from typing import Any

import torch
import torch.nn as nn
from torch.utils.data import DataLoader

from core.metric_queue import MetricBroker
from training.data_processor import ProcessedData
from training.metrics import (
    compute_confusion_matrix,
    compute_feature_importance,
    compute_regression_metrics,
    evaluate_classification,
    evaluate_regression,
    sample_predictions,
)
from training.models import ModelConfig, ModelFactory, ModelType


@dataclass
class TrainingConfig:
    model_type: ModelType
    learning_rate: float = 1e-3
    epochs: int = 50
    batch_size: int = 32
    hidden_sizes: list[int] = field(default_factory=lambda: [64, 32])
    dropout: float = 0.2
    n_filters: int = 16
    kernel_size: int = 3


class Trainer:
    def __init__(self, broker: MetricBroker, device: torch.device | None = None):
        self.broker = broker
        self.device = device or torch.device("cuda" if torch.cuda.is_available() else "cpu")

    def _train_epoch_classification(self, model, loader, optimizer, criterion):
        model.train()
        total_loss, total_correct, total_count = 0.0, 0, 0
        for X, y in loader:
            X, y = X.to(self.device), y.to(self.device)
            optimizer.zero_grad()
            logits = model(X)
            loss = criterion(logits, y)
            loss.backward()
            optimizer.step()
            total_loss += float(loss.item()) * X.size(0)
            preds = logits.argmax(dim=1)
            total_correct += int((preds == y).sum().item())
            total_count += X.size(0)
        return total_loss / max(total_count, 1), total_correct / max(total_count, 1)

    def _train_epoch_regression(self, model, loader, optimizer, criterion):
        model.train()
        total_loss, total_count = 0.0, 0
        for X, y in loader:
            X, y = X.to(self.device), y.to(self.device)
            if y.dim() == 1:
                y = y.unsqueeze(1)
            optimizer.zero_grad()
            out = model(X)
            loss = criterion(out, y)
            loss.backward()
            optimizer.step()
            total_loss += float(loss.item()) * X.size(0)
            total_count += X.size(0)
        return total_loss / max(total_count, 1)

    async def train(
        self,
        run_id: str,
        config: TrainingConfig,
        data: ProcessedData,
    ) -> tuple[nn.Module, list[dict[str, Any]]]:
        n_outputs = data.n_classes if data.task_type == "classification" else 1
        model_cfg = ModelConfig(
            model_type=config.model_type,
            n_features=data.n_features,
            n_outputs=n_outputs,
            hidden_sizes=config.hidden_sizes,
            dropout=config.dropout,
            n_filters=config.n_filters,
            kernel_size=config.kernel_size,
        )
        model = ModelFactory.create(model_cfg).to(self.device)
        optimizer = torch.optim.Adam(model.parameters(), lr=config.learning_rate)

        if data.task_type == "classification":
            criterion = nn.CrossEntropyLoss()
        else:
            criterion = nn.MSELoss()

        history: list[dict[str, Any]] = []
        start = time.time()

        await self.broker.publish(run_id, {
            "type": "training_started",
            "feature_names": data.feature_names,
            "class_names": data.class_names,
            "task_type": data.task_type,
            "n_train": data.stats["n_train"],
            "n_val": data.stats["n_val"],
        })

        for epoch in range(config.epochs):
            if data.task_type == "classification":
                train_loss, train_acc = self._train_epoch_classification(model, data.train_loader, optimizer, criterion)
                val = evaluate_classification(model, data.val_loader, criterion, self.device)
                confusion = compute_confusion_matrix(val["y_true"], val["y_pred"], data.n_classes)
                importance = compute_feature_importance(model, data.val_loader, data.feature_names, self.device, task_type="classification")
                metric: dict[str, Any] = {
                    "step": epoch + 1,
                    "total_steps": config.epochs,
                    "train_loss": float(train_loss),
                    "val_loss": float(val["loss"]),
                    "train_accuracy": float(train_acc),
                    "val_accuracy": float(val["accuracy"]),
                    "confusion_matrix": confusion,
                    "feature_importance": importance,
                    "learning_rate": float(optimizer.param_groups[0]["lr"]),
                }
            else:
                train_loss = self._train_epoch_regression(model, data.train_loader, optimizer, criterion)
                val = evaluate_regression(model, data.val_loader, criterion, self.device)
                # un-standardize for human-readable metrics
                y_mean = data.stats.get("target_mean", 0.0)
                y_std = data.stats.get("target_std", 1.0)
                yt = [v * y_std + y_mean for v in val["y_true"]]
                yp = [v * y_std + y_mean for v in val["y_pred"]]
                reg = compute_regression_metrics(yt, yp)
                importance = compute_feature_importance(model, data.val_loader, data.feature_names, self.device, task_type="regression")
                metric = {
                    "step": epoch + 1,
                    "total_steps": config.epochs,
                    "train_loss": float(train_loss),
                    "val_loss": float(val["loss"]),
                    "predictions_vs_actual": sample_predictions(yt, yp),
                    "feature_importance": importance,
                    "custom_metrics": reg,
                    "learning_rate": float(optimizer.param_groups[0]["lr"]),
                }

            history.append(metric)
            await self.broker.publish(run_id, metric)
            await asyncio.sleep(0.05)

        elapsed = time.time() - start
        await self.broker.publish(run_id, {
            "type": "training_complete",
            "training_time_seconds": elapsed,
            "total_steps": config.epochs,
            "final_metrics": history[-1] if history else {},
        })

        return model, history
