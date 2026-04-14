from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal

import torch
import torch.nn as nn

ModelType = Literal["mlp", "tabular_cnn", "logistic_regression"]


@dataclass
class ModelConfig:
    model_type: ModelType
    n_features: int
    n_outputs: int                       # n_classes for classification; 1 for regression
    hidden_sizes: list[int] = field(default_factory=lambda: [64, 32])
    dropout: float = 0.2
    n_filters: int = 16
    kernel_size: int = 3


class MLP(nn.Module):
    def __init__(self, n_features: int, n_outputs: int, hidden_sizes: list[int], dropout: float):
        super().__init__()
        layers: list[nn.Module] = []
        prev = n_features
        for h in hidden_sizes:
            layers.append(nn.Linear(prev, h))
            layers.append(nn.BatchNorm1d(h))
            layers.append(nn.ReLU())
            if dropout > 0:
                layers.append(nn.Dropout(dropout))
            prev = h
        layers.append(nn.Linear(prev, n_outputs))
        self.net = nn.Sequential(*layers)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.net(x)


class TabularCNN(nn.Module):
    """1D CNN over tabular features (treat each feature as a position, channels=1)."""

    def __init__(self, n_features: int, n_outputs: int, n_filters: int, kernel_size: int, dropout: float):
        super().__init__()
        padding = kernel_size // 2
        self.conv1 = nn.Conv1d(1, n_filters, kernel_size=kernel_size, padding=padding)
        self.bn1 = nn.BatchNorm1d(n_filters)
        self.conv2 = nn.Conv1d(n_filters, n_filters * 2, kernel_size=kernel_size, padding=padding)
        self.bn2 = nn.BatchNorm1d(n_filters * 2)
        self.relu = nn.ReLU()
        self.dropout = nn.Dropout(dropout)
        self.flatten = nn.Flatten()
        self.fc = nn.Linear(n_filters * 2 * n_features, n_outputs)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        x = x.unsqueeze(1)
        x = self.relu(self.bn1(self.conv1(x)))
        x = self.relu(self.bn2(self.conv2(x)))
        x = self.dropout(x)
        x = self.flatten(x)
        return self.fc(x)


class LogisticRegression(nn.Module):
    """Single linear layer; works as both classifier and regressor depending on n_outputs."""

    def __init__(self, n_features: int, n_outputs: int):
        super().__init__()
        self.linear = nn.Linear(n_features, n_outputs)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        return self.linear(x)


class ModelFactory:
    @staticmethod
    def create(config: ModelConfig) -> nn.Module:
        if config.model_type == "mlp":
            return MLP(config.n_features, config.n_outputs, config.hidden_sizes, config.dropout)
        if config.model_type == "tabular_cnn":
            return TabularCNN(
                config.n_features, config.n_outputs,
                n_filters=config.n_filters,
                kernel_size=config.kernel_size,
                dropout=config.dropout,
            )
        if config.model_type == "logistic_regression":
            return LogisticRegression(config.n_features, config.n_outputs)
        raise ValueError(f"Unknown model_type: {config.model_type}")
