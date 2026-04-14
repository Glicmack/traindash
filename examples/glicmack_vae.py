"""GLICMACK-style VAE template — drop-in pattern for the real 3D eye VAE.

Trains a tiny VAE on synthetic 16x16 "eye-like" images (a moving Gaussian blob).
Streams to TrainDash:
- per-epoch losses (recon, kl, total)
- every 5 epochs: a 4x grid of reconstructions + a 4x grid of latent interpolations
- every 20 epochs: an MP4 "rotation" video (synthetic camera sweep over a sample)
- system metrics (CPU/RAM, GPU if present, process memory)

Runnable on CPU in ~3-5 min. Replace the SyntheticEyes dataset and Decoder.render()
hook with your real VAE training — the run.log_image / run.log_video calls stay identical.

Requires:
    pip install -e ./sdk/python torch numpy
"""
from __future__ import annotations

import io
import math

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from PIL import Image

from traindash import TrainDashClient

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
IMG = 16
LATENT = 8


# ---------- Synthetic "eye" data ----------

def synthetic_eyes(n: int) -> torch.Tensor:
    """Return n images of a centered iris+pupil with random offset, scale, brightness."""
    out = np.zeros((n, IMG, IMG), dtype=np.float32)
    yy, xx = np.meshgrid(np.linspace(-1, 1, IMG), np.linspace(-1, 1, IMG), indexing="ij")
    for i in range(n):
        cx, cy = np.random.uniform(-0.2, 0.2, size=2)
        r_iris = np.random.uniform(0.5, 0.7)
        r_pupil = r_iris * np.random.uniform(0.3, 0.5)
        r2 = (xx - cx) ** 2 + (yy - cy) ** 2
        iris = (r2 < r_iris ** 2).astype(np.float32) * np.random.uniform(0.6, 0.9)
        pupil = (r2 < r_pupil ** 2).astype(np.float32) * np.random.uniform(0.0, 0.1) - iris
        out[i] = np.clip(iris + pupil, 0, 1)
    return torch.from_numpy(out).view(n, IMG * IMG)


# ---------- Tiny VAE ----------

class VAE(nn.Module):
    def __init__(self):
        super().__init__()
        self.enc = nn.Sequential(nn.Linear(IMG * IMG, 128), nn.ReLU(), nn.Linear(128, 64), nn.ReLU())
        self.fc_mu = nn.Linear(64, LATENT)
        self.fc_logvar = nn.Linear(64, LATENT)
        self.dec = nn.Sequential(
            nn.Linear(LATENT, 64), nn.ReLU(),
            nn.Linear(64, 128), nn.ReLU(),
            nn.Linear(128, IMG * IMG), nn.Sigmoid(),
        )

    def forward(self, x):
        h = self.enc(x)
        mu, logvar = self.fc_mu(h), self.fc_logvar(h)
        std = torch.exp(0.5 * logvar)
        z = mu + std * torch.randn_like(std)
        return self.dec(z), mu, logvar


def vae_loss(recon, x, mu, logvar):
    bce = F.binary_cross_entropy(recon, x, reduction="sum") / x.size(0)
    kl = -0.5 * torch.sum(1 + logvar - mu.pow(2) - logvar.exp()) / x.size(0)
    return bce + 0.5 * kl, bce, kl


# ---------- Render helpers ----------

def to_pil(arr_flat: torch.Tensor) -> Image.Image:
    arr = arr_flat.detach().cpu().numpy().reshape(IMG, IMG)
    arr = (np.clip(arr, 0, 1) * 255).astype(np.uint8)
    img = Image.fromarray(arr, mode="L").resize((128, 128), Image.NEAREST)
    return img.convert("RGB")


def grid(images: list[Image.Image], cols: int = 4) -> Image.Image:
    """Tile a list of PIL images into a grid."""
    w, h = images[0].size
    rows = math.ceil(len(images) / cols)
    out = Image.new("RGB", (cols * w, rows * h), color=(10, 10, 15))
    for i, img in enumerate(images):
        out.paste(img, ((i % cols) * w, (i // cols) * h))
    return out


def rotation_frames(reference_image: torch.Tensor, n_frames: int = 24) -> list[np.ndarray]:
    """Synthetic 'camera rotation' — translate + scale a sample image over n_frames."""
    base = reference_image.detach().cpu().numpy().reshape(IMG, IMG)
    base = (np.clip(base, 0, 1) * 255).astype(np.uint8)
    pil_base = Image.fromarray(base, mode="L").resize((128, 128), Image.NEAREST).convert("RGB")
    frames = []
    for i in range(n_frames):
        angle = (i / n_frames) * 360
        rotated = pil_base.rotate(angle, resample=Image.BILINEAR, fillcolor=(10, 10, 15))
        frames.append(np.asarray(rotated))
    return frames


# ---------- Training ----------

def main(epochs: int = 60, batch: int = 64):
    print(f"Device: {DEVICE}")
    model = VAE().to(DEVICE)
    opt = torch.optim.Adam(model.parameters(), lr=1e-3)

    client = TrainDashClient("http://127.0.0.1:8000")
    run = client.create_run(
        name="glicmack-vae-template",
        framework="pytorch",
        task_type="generation",
        tags=["vae", "template", "glicmack"],
    )
    print(f"Watch live at: {run.dashboard_url}")
    run.enable_system_metrics(interval=3)

    try:
        for epoch in range(1, epochs + 1):
            x = synthetic_eyes(batch).to(DEVICE)
            recon, mu, logvar = model(x)
            loss, bce, kl = vae_loss(recon, x, mu, logvar)
            opt.zero_grad(); loss.backward(); opt.step()

            run.log(
                step=epoch,
                total_steps=epochs,
                train_loss=float(loss.item()),
                recon_loss=float(bce.item()),
                kl_loss=float(kl.item()),
            )

            if epoch % 5 == 0 or epoch == 1:
                # Reconstructions
                with torch.no_grad():
                    sample = synthetic_eyes(4).to(DEVICE)
                    recon_s, _, _ = model(sample)
                pairs = []
                for i in range(4):
                    pairs.append(to_pil(sample[i]))
                    pairs.append(to_pil(recon_s[i]))
                run.log_image(epoch, "reconstructions", grid(pairs, cols=4),
                              caption=f"epoch {epoch}: input vs reconstruction (alt rows)")

                # Latent interpolation
                with torch.no_grad():
                    z1 = torch.randn(1, LATENT, device=DEVICE)
                    z2 = torch.randn(1, LATENT, device=DEVICE)
                    interp_imgs = []
                    for t in np.linspace(0, 1, 8):
                        z = (1 - t) * z1 + t * z2
                        interp_imgs.append(to_pil(model.dec(z)[0]))
                run.log_image(epoch, "latent_interp", grid(interp_imgs, cols=8),
                              caption=f"epoch {epoch}: latent interpolation")

            if epoch % 20 == 0:
                # Synthetic 3D rotation video
                with torch.no_grad():
                    z = torch.randn(1, LATENT, device=DEVICE)
                    sample_img = model.dec(z)[0]
                frames = rotation_frames(sample_img, n_frames=24)
                run.log_video(epoch, "rotation_3d", frames_or_path=frames, fps=12,
                              caption=f"epoch {epoch}: synthetic 360 rotation of decoded sample")

            if epoch % 10 == 0:
                print(f"epoch {epoch:3d} | loss={loss.item():.3f} bce={bce.item():.3f} kl={kl.item():.3f}")

        run.complete(summary=f"VAE done. Final loss={loss.item():.3f}")
    except Exception as e:
        run.error(str(e))
        raise
    finally:
        run.disable_system_metrics()


if __name__ == "__main__":
    main()
