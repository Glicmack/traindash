from __future__ import annotations

import io
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Optional

from PIL import Image

BASE_DIR = Path(__file__).resolve().parent.parent
MEDIA_DIR = BASE_DIR / "media"
MEDIA_DIR.mkdir(exist_ok=True)

MAX_IMAGE_BYTES = 10 * 1024 * 1024
MAX_VIDEO_BYTES = 100 * 1024 * 1024

ALLOWED_IMAGE_CT = {"image/png", "image/jpeg", "image/jpg", "image/webp"}
ALLOWED_VIDEO_CT = {"video/mp4"}


@dataclass
class MediaItem:
    step: int
    tag: str
    media_type: str  # "image" | "video"
    filename: str
    url: str          # relative URL served by the backend
    caption: Optional[str]
    created_at: float


class MediaStore:
    @staticmethod
    def _run_root(run_id: str) -> Path:
        return MEDIA_DIR / run_id

    @staticmethod
    def _step_root(run_id: str, step: int) -> Path:
        return MediaStore._run_root(run_id) / f"{int(step):06d}"

    @staticmethod
    def _tag_root(run_id: str, step: int, tag: str) -> Path:
        safe_tag = "".join(c for c in tag if c.isalnum() or c in ("_", "-")).strip() or "_"
        return MediaStore._step_root(run_id, step) / safe_tag

    @staticmethod
    def save_image(run_id: str, step: int, tag: str, raw: bytes, caption: Optional[str] = None) -> MediaItem:
        if len(raw) > MAX_IMAGE_BYTES:
            raise ValueError(f"Image too large: {len(raw)} bytes (max {MAX_IMAGE_BYTES}).")
        try:
            img = Image.open(io.BytesIO(raw))
            img.load()
        except Exception as e:
            raise ValueError(f"Could not decode image: {e}") from e
        out_dir = MediaStore._tag_root(run_id, step, tag)
        out_dir.mkdir(parents=True, exist_ok=True)
        filename = f"{uuid.uuid4().hex}.png"
        out_path = out_dir / filename
        # Normalize to PNG regardless of upload format.
        if img.mode not in ("RGB", "RGBA", "L"):
            img = img.convert("RGBA")
        img.save(out_path, format="PNG")
        return MediaStore._to_item(run_id, step, tag, filename, "image", caption)

    @staticmethod
    def save_video(run_id: str, step: int, tag: str, raw: bytes, caption: Optional[str] = None) -> MediaItem:
        if len(raw) > MAX_VIDEO_BYTES:
            raise ValueError(f"Video too large: {len(raw)} bytes (max {MAX_VIDEO_BYTES}).")
        out_dir = MediaStore._tag_root(run_id, step, tag)
        out_dir.mkdir(parents=True, exist_ok=True)
        filename = f"{uuid.uuid4().hex}.mp4"
        out_path = out_dir / filename
        with open(out_path, "wb") as f:
            f.write(raw)
        return MediaStore._to_item(run_id, step, tag, filename, "video", caption)

    @staticmethod
    def _to_item(run_id: str, step: int, tag: str, filename: str, media_type: str, caption: Optional[str]) -> MediaItem:
        path = MediaStore._tag_root(run_id, step, tag) / filename
        created = path.stat().st_mtime if path.exists() else 0.0
        return MediaItem(
            step=step,
            tag=tag,
            media_type=media_type,
            filename=filename,
            url=f"/api/runs/{run_id}/media/file/{int(step):06d}/{tag}/{filename}",
            caption=caption,
            created_at=created,
        )

    @staticmethod
    def list(run_id: str, step: Optional[int] = None, tag: Optional[str] = None) -> list[MediaItem]:
        root = MediaStore._run_root(run_id)
        if not root.exists():
            return []
        items: list[MediaItem] = []
        step_dirs = [root / f"{int(step):06d}"] if step is not None else sorted(root.iterdir())
        for sdir in step_dirs:
            if not sdir.is_dir():
                continue
            try:
                step_num = int(sdir.name)
            except ValueError:
                continue
            tag_dirs = [sdir / tag] if tag is not None else sorted(sdir.iterdir())
            for tdir in tag_dirs:
                if not tdir.is_dir():
                    continue
                t = tdir.name
                for fp in sorted(tdir.iterdir()):
                    if not fp.is_file():
                        continue
                    mt = "image" if fp.suffix.lower() == ".png" else ("video" if fp.suffix.lower() == ".mp4" else None)
                    if mt is None:
                        continue
                    items.append(MediaItem(
                        step=step_num,
                        tag=t,
                        media_type=mt,
                        filename=fp.name,
                        url=f"/api/runs/{run_id}/media/file/{int(step_num):06d}/{t}/{fp.name}",
                        caption=None,
                        created_at=fp.stat().st_mtime,
                    ))
        return items

    @staticmethod
    def resolve(run_id: str, step: int, tag: str, filename: str) -> Optional[Path]:
        if any(c in filename for c in ("..", "/", "\\")):
            return None
        path = MediaStore._tag_root(run_id, step, tag) / filename
        if not path.exists() or not path.is_file():
            return None
        return path
