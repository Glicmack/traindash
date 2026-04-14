from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Literal, Optional

import numpy as np
import pandas as pd
import torch
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import LabelEncoder, StandardScaler
from torch.utils.data import DataLoader, TensorDataset

TaskType = Literal["classification", "regression"]


@dataclass
class ProcessedData:
    train_loader: DataLoader
    val_loader: DataLoader
    feature_names: list[str]
    class_names: list[str]
    n_features: int
    n_classes: int               # for regression: 1
    task_type: TaskType
    stats: dict[str, Any]


class DataProcessor:
    CLASSIFICATION_THRESHOLD = 20  # numeric targets with ≤ this many unique vals → classification

    def __init__(self, val_split: float = 0.2, random_state: int = 42):
        self.val_split = val_split
        self.random_state = random_state

    def read_csv(self, csv_path: str) -> pd.DataFrame:
        try:
            df = pd.read_csv(csv_path)
        except pd.errors.EmptyDataError as e:
            raise ValueError("CSV file is empty or has no header row.") from e
        except pd.errors.ParserError as e:
            raise ValueError(f"Could not parse CSV: {e}") from e
        if df.empty:
            raise ValueError("CSV has no rows.")
        return df

    def summarize(self, df: pd.DataFrame) -> dict[str, Any]:
        preview = df.head(5).fillna("").astype(str).to_dict(orient="records")
        stats = {}
        for col in df.columns:
            series = df[col]
            dtype = "numeric" if pd.api.types.is_numeric_dtype(series) else "categorical"
            stats[col] = {
                "dtype": dtype,
                "nulls": int(series.isna().sum()),
                "unique": int(series.nunique(dropna=True)),
            }
            if dtype == "numeric":
                stats[col]["min"] = float(series.min()) if not series.isna().all() else None
                stats[col]["max"] = float(series.max()) if not series.isna().all() else None
                stats[col]["mean"] = float(series.mean()) if not series.isna().all() else None
        return {"columns": list(df.columns), "rows": int(len(df)), "preview": preview, "stats": stats}

    def detect_task_type(self, target: pd.Series) -> TaskType:
        if not pd.api.types.is_numeric_dtype(target):
            return "classification"
        if target.nunique(dropna=True) <= self.CLASSIFICATION_THRESHOLD:
            return "classification"
        return "regression"

    def process(
        self,
        csv_path: str,
        target_column: str,
        batch_size: int = 32,
        task_type: Optional[TaskType] = None,
    ) -> ProcessedData:
        df = self.read_csv(csv_path)
        if target_column not in df.columns:
            raise ValueError(f"Target column '{target_column}' not in CSV columns: {list(df.columns)}")

        df = df.dropna(subset=[target_column]).reset_index(drop=True)

        y_raw = df[target_column]
        X_raw = df.drop(columns=[target_column])

        resolved_task = task_type or self.detect_task_type(y_raw)

        numeric_cols = [c for c in X_raw.columns if pd.api.types.is_numeric_dtype(X_raw[c])]
        categorical_cols = [c for c in X_raw.columns if c not in numeric_cols]

        for col in numeric_cols:
            X_raw[col] = X_raw[col].fillna(X_raw[col].mean())
        for col in categorical_cols:
            mode_vals = X_raw[col].mode(dropna=True)
            fill = mode_vals.iloc[0] if not mode_vals.empty else ""
            X_raw[col] = X_raw[col].fillna(fill).astype(str)

        for col in categorical_cols:
            X_raw[col] = LabelEncoder().fit_transform(X_raw[col])

        feature_names = list(X_raw.columns)
        X = X_raw.to_numpy(dtype=np.float32)

        if numeric_cols or categorical_cols:
            scaler = StandardScaler()
            X = scaler.fit_transform(X).astype(np.float32)

        if len(X) < 10:
            raise ValueError("Dataset has fewer than 10 rows after cleaning; cannot train.")

        if resolved_task == "classification":
            y_encoder = LabelEncoder()
            y = y_encoder.fit_transform(y_raw.astype(str)).astype(np.int64)
            class_names = [str(c) for c in y_encoder.classes_]
            n_classes = len(class_names)
            y_tensor = torch.from_numpy(y)
            stratify = y if len(set(y)) > 1 else None
        else:
            y = y_raw.to_numpy(dtype=np.float32)
            # Standardize regression targets so loss is well-scaled.
            self._y_mean = float(np.mean(y))
            self._y_std = float(np.std(y) or 1.0)
            y = ((y - self._y_mean) / self._y_std).astype(np.float32)
            class_names = []
            n_classes = 1
            y_tensor = torch.from_numpy(y).unsqueeze(1)
            stratify = None

        X_train, X_val, y_train, y_val = train_test_split(
            X, y_tensor.numpy(),
            test_size=self.val_split,
            random_state=self.random_state,
            stratify=stratify,
        )

        if resolved_task == "classification":
            train_y = torch.from_numpy(y_train.astype(np.int64))
            val_y = torch.from_numpy(y_val.astype(np.int64))
        else:
            train_y = torch.from_numpy(y_train.astype(np.float32))
            val_y = torch.from_numpy(y_val.astype(np.float32))

        train_ds = TensorDataset(torch.from_numpy(X_train), train_y)
        val_ds = TensorDataset(torch.from_numpy(X_val), val_y)

        train_loader = DataLoader(train_ds, batch_size=batch_size, shuffle=True)
        val_loader = DataLoader(val_ds, batch_size=batch_size, shuffle=False)

        stats = {
            "n_train": len(X_train),
            "n_val": len(X_val),
            "numeric_cols": numeric_cols,
            "categorical_cols": categorical_cols,
        }
        if resolved_task == "regression":
            stats["target_mean"] = self._y_mean
            stats["target_std"] = self._y_std

        return ProcessedData(
            train_loader=train_loader,
            val_loader=val_loader,
            feature_names=feature_names,
            class_names=class_names,
            n_features=X.shape[1],
            n_classes=n_classes,
            task_type=resolved_task,
            stats=stats,
        )
