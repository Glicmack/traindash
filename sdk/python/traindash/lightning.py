"""PyTorch Lightning integration.

    from traindash import TrainDashClient
    from traindash.lightning import TrainDashLogger

    logger = TrainDashLogger(TrainDashClient().create_run(name="my-run", framework="pytorch"))
    print(f"Watch live at: {logger.run.dashboard_url}")

    trainer = pl.Trainer(logger=logger, max_epochs=10)
    trainer.fit(model, datamodule)

No training-loop changes needed — Lightning's `self.log(...)` calls route through
Logger.log_metrics() and the dashboard auto-renders whatever keys you emit.
Unknown keys go into custom_metrics (one live chart per key).
"""
from __future__ import annotations

from typing import Any, Mapping, Optional

try:
    from pytorch_lightning.loggers import Logger
    from pytorch_lightning.utilities import rank_zero_only
except Exception:  # pragma: no cover - optional dep
    try:
        from lightning.pytorch.loggers import Logger  # type: ignore
        from lightning.pytorch.utilities import rank_zero_only  # type: ignore
    except Exception as e:
        raise ImportError(
            "TrainDashLogger requires pytorch_lightning or lightning. "
            "Install with: pip install pytorch_lightning"
        ) from e

from .client import TrainRun


class TrainDashLogger(Logger):
    """Lightning logger that forwards all metrics to a TrainDash run."""

    def __init__(self, run: TrainRun, total_steps: Optional[int] = None):
        super().__init__()
        self.run = run
        self._total_steps = total_steps
        self._last_step = -1

    @property
    def name(self) -> str:
        return "TrainDash"

    @property
    def version(self) -> str:
        return self.run.run_id

    @property
    def save_dir(self) -> Optional[str]:
        return None

    @property
    def log_dir(self) -> Optional[str]:
        return None

    @rank_zero_only
    def log_hyperparams(self, params: Mapping[str, Any], *args, **kwargs) -> None:
        # Hyperparams aren't streamed; stored on the run record via training_started metadata if needed.
        pass

    @rank_zero_only
    def log_metrics(self, metrics: Mapping[str, Any], step: Optional[int] = None) -> None:
        if step is None or step <= self._last_step:
            step = (self._last_step + 1) if self._last_step >= 0 else 0
        self._last_step = int(step)

        known_map = {
            "train_loss": "train_loss",
            "val_loss": "val_loss",
            "train_acc": "train_accuracy",
            "val_acc": "val_accuracy",
            "train_accuracy": "train_accuracy",
            "val_accuracy": "val_accuracy",
            "lr": "learning_rate",
            "learning_rate": "learning_rate",
            "loss": "train_loss",   # default Lightning key
        }

        known: dict[str, Any] = {}
        custom: dict[str, float] = {}
        for k, v in metrics.items():
            if isinstance(v, bool) or not isinstance(v, (int, float)):
                continue
            mapped = known_map.get(k)
            if mapped:
                known[mapped] = float(v)
            else:
                custom[k] = float(v)

        if not known and not custom:
            return

        payload: dict[str, Any] = {"step": int(step)}
        if self._total_steps:
            payload["total_steps"] = int(self._total_steps)
        payload.update(known)
        if custom:
            payload["custom_metrics"] = custom

        # Forward via the SDK's POST helper.
        self.run._post(f"/api/external/{self.run.run_id}/metric", payload)

    @rank_zero_only
    def finalize(self, status: str) -> None:
        if status == "success":
            self.run.complete(summary="Lightning run complete.")
        elif status == "failed":
            self.run.error("Lightning run failed.")
