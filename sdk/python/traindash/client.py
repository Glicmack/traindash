"""TrainDash Python SDK.

Stream ML training metrics to a live TrainDash dashboard in 3 lines of code.

    from traindash import TrainDashClient

    client = TrainDashClient(base_url="http://localhost:8000")
    run = client.create_run(name="my-experiment", framework="pytorch")

    for step in range(1, 51):
        # ... your training step ...
        run.log(step=step, total_steps=50, train_loss=loss, val_accuracy=acc)

    run.complete(summary="Best val acc: 0.94")
"""
from __future__ import annotations

import warnings
from typing import Any, Optional

import requests

def _coerce_image_to_png_bytes(image: Any) -> bytes:
    """Accept PIL.Image, numpy array, bytes, or filepath → PNG bytes."""
    import io as _io

    # bytes already
    if isinstance(image, (bytes, bytearray)):
        return bytes(image)

    # filepath
    if isinstance(image, str):
        with open(image, "rb") as f:
            return f.read()

    # Try PIL first
    try:
        from PIL import Image as _PILImage
        if isinstance(image, _PILImage.Image):
            buf = _io.BytesIO()
            img = image
            if img.mode not in ("RGB", "RGBA", "L"):
                img = img.convert("RGBA")
            img.save(buf, format="PNG")
            return buf.getvalue()
    except ImportError:
        _PILImage = None  # type: ignore

    # Try numpy array → PIL → PNG
    try:
        import numpy as _np
        if isinstance(image, _np.ndarray):
            arr = image
            if arr.dtype != _np.uint8:
                # assume float in [0,1], scale up
                arr = (_np.clip(arr, 0.0, 1.0) * 255).astype(_np.uint8)
            if _PILImage is None:
                from PIL import Image as _PILImage  # noqa
            mode = "L" if arr.ndim == 2 else ("RGBA" if arr.shape[-1] == 4 else "RGB")
            img = _PILImage.fromarray(arr, mode=mode)
            buf = _io.BytesIO()
            img.save(buf, format="PNG")
            return buf.getvalue()
    except ImportError:
        pass

    raise TypeError(f"Unsupported image type: {type(image).__name__}. Pass PIL.Image, numpy.ndarray, bytes, or filepath.")


def _frames_to_mp4_bytes(frames: Any, fps: int = 24) -> bytes:
    """Encode a sequence of numpy frames to MP4 bytes using imageio."""
    try:
        import imageio.v3 as iio
    except ImportError as e:
        raise ImportError(
            "Encoding numpy frames to MP4 requires imageio. Install with: pip install 'imageio[ffmpeg]'"
        ) from e
    import io as _io
    import numpy as _np

    frames_arr = [_np.asarray(f) for f in frames]
    if not frames_arr:
        raise ValueError("frames is empty")
    # Normalize dtype to uint8
    if frames_arr[0].dtype != _np.uint8:
        frames_arr = [(_np.clip(f, 0.0, 1.0) * 255).astype(_np.uint8) for f in frames_arr]

    # Use imageio v2 mimsave for MP4 — more reliable across imageio versions on Windows
    import imageio
    import tempfile
    import os
    fd, tmp_path = tempfile.mkstemp(suffix=".mp4")
    os.close(fd)
    try:
        imageio.mimsave(tmp_path, frames_arr, fps=fps, codec="libx264", quality=8)
        with open(tmp_path, "rb") as f:
            return f.read()
    finally:
        try:
            os.remove(tmp_path)
        except OSError:
            pass


STANDARD_KEYS = {
    "total_steps",
    "train_loss",
    "val_loss",
    "train_accuracy",
    "val_accuracy",
    "learning_rate",
    "confusion_matrix",
    "feature_importance",
    "predictions_vs_actual",
}


class TrainDashClient:
    def __init__(self, base_url: str = "http://localhost:8000", timeout: float = 5.0):
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self._session = requests.Session()

    def create_run(
        self,
        name: str,
        framework: str = "other",
        task_type: str = "other",
        description: str = "",
        tags: Optional[list[str]] = None,
    ) -> "TrainRun":
        """Create a new external run and return a handle for logging metrics."""
        payload = {
            "name": name,
            "framework": framework,
            "task_type": task_type,
            "description": description,
            "tags": tags or [],
        }
        r = self._session.post(f"{self.base_url}/api/external/create", json=payload, timeout=self.timeout)
        r.raise_for_status()
        body = r.json()
        return TrainRun(
            base_url=self.base_url,
            run_id=body["run_id"],
            api_key=body["api_key"],
            dashboard_url=body["dashboard_url"],
            session=self._session,
            timeout=self.timeout,
        )

    def attach(self, run_id: str, api_key: str) -> "TrainRun":
        """Attach to an existing run (e.g. created via the /connect UI)."""
        return TrainRun(
            base_url=self.base_url,
            run_id=run_id,
            api_key=api_key,
            dashboard_url=f"{self.base_url}/dashboard/{run_id}",
            session=self._session,
            timeout=self.timeout,
        )


def run_from_env() -> Optional["TrainRun"]:
    """Build a TrainRun from TRAINDASH_* env vars if present, else None.

    This is the magic that makes `traindash run script.py` work: the CLI wrapper
    sets TRAINDASH_RUN_ID / TRAINDASH_API_KEY / TRAINDASH_BASE_URL, and the user's
    script just calls `traindash.run_from_env()` to attach.
    """
    import os
    rid = os.environ.get("TRAINDASH_RUN_ID")
    key = os.environ.get("TRAINDASH_API_KEY")
    base = os.environ.get("TRAINDASH_BASE_URL", "http://localhost:8000")
    if not rid or not key:
        return None
    return TrainDashClient(base_url=base).attach(run_id=rid, api_key=key)


class TrainRun:
    """A handle to a running dashboard run. Push metrics via `log()`."""

    def __init__(
        self,
        base_url: str,
        run_id: str,
        api_key: str,
        dashboard_url: str,
        session: Optional[requests.Session] = None,
        timeout: float = 5.0,
    ):
        self.base_url = base_url
        self.run_id = run_id
        self.api_key = api_key
        self.dashboard_url = dashboard_url
        self._session = session or requests.Session()
        self._timeout = timeout
        self._warned = False

    @property
    def _headers(self) -> dict[str, str]:
        return {"Authorization": f"Bearer {self.api_key}"}

    def log(self, step: int, total_steps: Optional[int] = None, **metrics: Any) -> None:
        """Push one step's metrics.

        Any kwarg whose name matches a standard schema field is mapped directly.
        Everything else goes into custom_metrics and gets its own live chart.
        """
        body: dict[str, Any] = {"step": int(step)}
        if total_steps is not None:
            body["total_steps"] = int(total_steps)

        custom: dict[str, float] = {}
        for key, value in metrics.items():
            if key in STANDARD_KEYS:
                body[key] = value
            else:
                if isinstance(value, (int, float)) and value is not True and value is not False:
                    custom[key] = float(value)
        if custom:
            existing = body.get("custom_metrics") or {}
            existing.update(custom)
            body["custom_metrics"] = existing

        self._post(f"/api/external/{self.run_id}/metric", body)

    def complete(self, summary: str = "", final_metrics: Optional[dict[str, Any]] = None) -> None:
        self._post(f"/api/external/{self.run_id}/complete", {
            "summary": summary,
            "final_metrics": final_metrics or {},
        })

    def error(self, message: str) -> None:
        self._post(f"/api/external/{self.run_id}/error", {"message": message})

    # ---------- Media logging ----------

    def log_image(self, step: int, tag: str, image: Any, caption: Optional[str] = None) -> None:
        """Log an image to the dashboard.

        `image` accepts: PIL.Image.Image, numpy.ndarray (HxW or HxWxC, uint8 or float in [0,1]),
        bytes (PNG/JPEG content), or a filepath string.
        """
        png_bytes = _coerce_image_to_png_bytes(image)
        self._upload_media(step=step, tag=tag, media_type="image", filename=f"{tag}.png",
                           content_type="image/png", data=png_bytes, caption=caption)

    def log_images(self, step: int, tag: str, images: list, captions: Optional[list[Optional[str]]] = None) -> None:
        """Log multiple images at the same (step, tag). Renders as a grid."""
        captions = captions or [None] * len(images)
        for img, cap in zip(images, captions):
            self.log_image(step=step, tag=tag, image=img, caption=cap)

    def log_video(self, step: int, tag: str, frames_or_path: Any, fps: int = 24, caption: Optional[str] = None) -> None:
        """Log a video.

        `frames_or_path` accepts: filepath to an MP4, OR a list/sequence of numpy arrays
        (frames), encoded to MP4 via imageio.
        """
        if isinstance(frames_or_path, str):
            with open(frames_or_path, "rb") as f:
                data = f.read()
        else:
            data = _frames_to_mp4_bytes(frames_or_path, fps=fps)
        self._upload_media(step=step, tag=tag, media_type="video", filename=f"{tag}.mp4",
                           content_type="video/mp4", data=data, caption=caption)

    def _upload_media(self, step: int, tag: str, media_type: str, filename: str,
                      content_type: str, data: bytes, caption: Optional[str]) -> None:
        files = {"file": (filename, data, content_type)}
        form = {"step": str(int(step)), "tag": tag, "media_type": media_type}
        if caption:
            form["caption"] = caption
        try:
            r = self._session.post(
                f"{self.base_url}/api/external/{self.run_id}/media",
                files=files,
                data=form,
                headers=self._headers,
                timeout=self._timeout * 6,
            )
            if r.status_code >= 400:
                self._warn(f"log media returned {r.status_code}: {r.text[:200]}")
        except requests.RequestException as e:
            self._warn(f"log media network error: {e}")

    def enable_system_metrics(self, interval: float = 5.0) -> None:
        """Start a daemon thread that POSTs CPU/RAM/GPU/disk/net metrics to the dashboard.

        Useful when the training process runs on a different host than the dashboard
        backend — the metrics reflect *this* machine.
        """
        from .system_metrics import ClientSystemCollector
        if getattr(self, "_sysmon", None) is not None:
            return
        self._sysmon = ClientSystemCollector(self, interval=interval)
        self._sysmon.start()

    def disable_system_metrics(self) -> None:
        sysmon = getattr(self, "_sysmon", None)
        if sysmon:
            sysmon.stop()
            self._sysmon = None

    def upload_model(self, filepath: str) -> None:
        with open(filepath, "rb") as f:
            files = {"file": (filepath, f, "application/octet-stream")}
            try:
                self._session.put(
                    f"{self.base_url}/api/external/{self.run_id}/model",
                    files=files,
                    headers=self._headers,
                    timeout=self._timeout * 6,  # bigger timeout for model upload
                )
            except requests.RequestException as e:
                self._warn(f"upload_model failed: {e}")

    def _post(self, path: str, body: dict[str, Any]) -> None:
        try:
            r = self._session.post(
                f"{self.base_url}{path}",
                json=body,
                headers=self._headers,
                timeout=self._timeout,
            )
            if r.status_code >= 400:
                self._warn(f"{path} returned {r.status_code}: {r.text[:200]}")
        except requests.RequestException as e:
            self._warn(f"{path} network error: {e}")

    def _warn(self, msg: str) -> None:
        if not self._warned:
            warnings.warn(f"[traindash] {msg} (subsequent errors suppressed)", RuntimeWarning)
            self._warned = True
