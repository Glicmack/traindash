from __future__ import annotations

import numpy as np
import torch
import torch.nn as nn
from sklearn.metrics import (
    confusion_matrix as sk_confusion,
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)
from torch.utils.data import DataLoader


def compute_confusion_matrix(y_true: list[int], y_pred: list[int], n_classes: int) -> list[list[int]]:
    labels = list(range(n_classes))
    cm = sk_confusion(y_true, y_pred, labels=labels)
    return cm.astype(int).tolist()


@torch.no_grad()
def evaluate_classification(model: nn.Module, loader: DataLoader, criterion: nn.Module, device: torch.device) -> dict:
    model.eval()
    total_loss = 0.0
    total_correct = 0
    total_count = 0
    all_true: list[int] = []
    all_pred: list[int] = []

    for X, y in loader:
        X, y = X.to(device), y.to(device)
        logits = model(X)
        loss = criterion(logits, y)
        total_loss += float(loss.item()) * X.size(0)
        preds = logits.argmax(dim=1)
        total_correct += int((preds == y).sum().item())
        total_count += X.size(0)
        all_true.extend(y.cpu().tolist())
        all_pred.extend(preds.cpu().tolist())

    return {
        "loss": total_loss / max(total_count, 1),
        "accuracy": total_correct / max(total_count, 1),
        "y_true": all_true,
        "y_pred": all_pred,
    }


@torch.no_grad()
def evaluate_regression(model: nn.Module, loader: DataLoader, criterion: nn.Module, device: torch.device) -> dict:
    model.eval()
    total_loss = 0.0
    total_count = 0
    all_true: list[float] = []
    all_pred: list[float] = []

    for X, y in loader:
        X, y = X.to(device), y.to(device)
        if y.dim() == 1:
            y = y.unsqueeze(1)
        out = model(X)
        loss = criterion(out, y)
        total_loss += float(loss.item()) * X.size(0)
        total_count += X.size(0)
        all_true.extend(y.cpu().squeeze(-1).tolist())
        all_pred.extend(out.cpu().squeeze(-1).tolist())

    return {
        "loss": total_loss / max(total_count, 1),
        "y_true": all_true,
        "y_pred": all_pred,
    }


def compute_regression_metrics(y_true: list[float], y_pred: list[float]) -> dict[str, float]:
    if not y_true:
        return {"r2": 0.0, "mae": 0.0, "rmse": 0.0}
    yt, yp = np.asarray(y_true), np.asarray(y_pred)
    return {
        "r2": float(r2_score(yt, yp)),
        "mae": float(mean_absolute_error(yt, yp)),
        "rmse": float(mean_squared_error(yt, yp) ** 0.5),
    }


def sample_predictions(y_true: list[float], y_pred: list[float], max_points: int = 200) -> dict[str, list[float]]:
    if len(y_true) <= max_points:
        return {"actual": [float(v) for v in y_true], "predicted": [float(v) for v in y_pred]}
    idx = np.linspace(0, len(y_true) - 1, max_points).astype(int)
    return {
        "actual": [float(y_true[i]) for i in idx],
        "predicted": [float(y_pred[i]) for i in idx],
    }


def compute_feature_importance(
    model: nn.Module,
    loader: DataLoader,
    feature_names: list[str],
    device: torch.device,
    task_type: str = "classification",
    max_batches: int = 5,
) -> dict[str, float]:
    model.eval()
    criterion = nn.CrossEntropyLoss() if task_type == "classification" else nn.MSELoss()
    sums = np.zeros(len(feature_names), dtype=np.float64)
    count = 0

    for i, (X, y) in enumerate(loader):
        if i >= max_batches:
            break
        X = X.to(device).detach().clone().requires_grad_(True)
        y = y.to(device)
        out = model(X)
        if task_type == "regression" and y.dim() == 1:
            y = y.unsqueeze(1)
        loss = criterion(out, y)
        grad = torch.autograd.grad(loss, X, retain_graph=False, create_graph=False)[0]
        sums += grad.detach().abs().mean(dim=0).cpu().numpy().astype(np.float64)
        count += 1

    if count == 0:
        return {name: 0.0 for name in feature_names}

    avg = sums / count
    total = avg.sum()
    if total > 0:
        avg = avg / total

    return {name: float(val) for name, val in zip(feature_names, avg)}
