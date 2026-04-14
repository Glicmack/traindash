"""Tiny DDPM on synthetic 8x8 images — demonstrates diffusion-style training metrics.

Trains a small U-Net-ish MLP to predict noise over T=100 timesteps. Fast on
CPU (~2-3 min). Streams noise_loss + a few diffusion-specific custom metrics.

Requirements: torch + SDK.
Run:
    python examples/diffusion_ddpm.py
"""
import math

import torch
import torch.nn as nn

from traindash import TrainDashClient

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
IMG_SIZE = 8 * 8
T = 100


def sample_images(n: int) -> torch.Tensor:
    """Synthetic 8x8 'images': horizontal or vertical stripes at random offsets."""
    imgs = torch.zeros(n, 8, 8)
    for i in range(n):
        offset = torch.randint(0, 8, (1,)).item()
        if torch.rand(1).item() < 0.5:
            imgs[i, offset, :] = 1.0
        else:
            imgs[i, :, offset] = 1.0
    return imgs.view(n, -1) * 2 - 1  # scale to [-1, 1]


def make_noise_schedule(T: int):
    betas = torch.linspace(1e-4, 0.02, T)
    alphas = 1 - betas
    alpha_bars = torch.cumprod(alphas, dim=0)
    return betas, alphas, alpha_bars


class NoisePredictor(nn.Module):
    """Simple MLP that predicts noise given x_t and t."""
    def __init__(self):
        super().__init__()
        self.time_embed = nn.Embedding(T, 16)
        self.net = nn.Sequential(
            nn.Linear(IMG_SIZE + 16, 128), nn.SiLU(),
            nn.Linear(128, 128), nn.SiLU(),
            nn.Linear(128, IMG_SIZE),
        )

    def forward(self, x, t):
        tv = self.time_embed(t)
        return self.net(torch.cat([x, tv], dim=-1))


def main(steps: int = 800, batch: int = 64):
    betas, alphas, alpha_bars = [a.to(DEVICE) for a in make_noise_schedule(T)]
    model = NoisePredictor().to(DEVICE)
    opt = torch.optim.Adam(model.parameters(), lr=1e-3)

    client = TrainDashClient()
    run = client.create_run(name="tiny-ddpm-stripes", framework="pytorch",
                            task_type="generation", tags=["diffusion", "ddpm"])
    print(f"Watch live at: {run.dashboard_url}")

    try:
        for step in range(1, steps + 1):
            x0 = sample_images(batch).to(DEVICE)
            t = torch.randint(0, T, (batch,), device=DEVICE)
            noise = torch.randn_like(x0)
            alpha_bar_t = alpha_bars[t].unsqueeze(-1)
            x_t = torch.sqrt(alpha_bar_t) * x0 + torch.sqrt(1 - alpha_bar_t) * noise

            pred = model(x_t, t)
            loss = ((pred - noise) ** 2).mean()

            opt.zero_grad(); loss.backward(); opt.step()

            if step % 10 == 0:
                # Compute "signal-to-noise ratio recovery" for fun
                with torch.no_grad():
                    snr = (pred ** 2).mean() / (noise ** 2 + 1e-6).mean()

                run.log(
                    step=step,
                    total_steps=steps,
                    train_loss=float(loss.item()),
                    learning_rate=opt.param_groups[0]["lr"],
                    noise_loss=float(loss.item()),
                    snr_ratio=float(snr.item()),
                    log_snr=float(math.log(max(snr.item(), 1e-6))),
                )
                if step % 100 == 0:
                    print(f"step {step:4d} | noise_loss={loss.item():.4f} snr={snr.item():.3f}")

        run.complete(summary=f"DDPM done, final_loss={loss.item():.4f}")
    except Exception as e:
        run.error(str(e))
        raise


if __name__ == "__main__":
    main()
