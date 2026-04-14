"""Tiny GAN on MNIST-like synthetic data.

Demonstrates streaming TWO separate losses (generator + discriminator) as
custom metrics — the dashboard auto-renders one live chart per key.

Fast on CPU (~2 min). No torchvision/MNIST required; data is synthetic.

Requirements: torch + the SDK.
Run:
    python examples/gan_mnist.py
"""
import torch
import torch.nn as nn

from traindash import TrainDashClient

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
IMG_DIM = 28 * 28
LATENT_DIM = 16


def fake_data(batch: int) -> torch.Tensor:
    """Synthetic 'images': centered gaussian blobs flattened to 784-d."""
    x = torch.randn(batch, 2) * 2
    grid = torch.stack(torch.meshgrid(
        torch.linspace(-3, 3, 28),
        torch.linspace(-3, 3, 28),
        indexing="ij",
    ), dim=-1)
    # Radial basis per sample — produces smooth-ish blobs.
    img = torch.stack([
        torch.exp(-((grid[..., 0] - cx) ** 2 + (grid[..., 1] - cy) ** 2) / 2.0)
        for cx, cy in x
    ]).view(batch, -1)
    return img


class Generator(nn.Module):
    def __init__(self):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(LATENT_DIM, 128), nn.ReLU(),
            nn.Linear(128, 256), nn.ReLU(),
            nn.Linear(256, IMG_DIM), nn.Sigmoid(),
        )

    def forward(self, z): return self.net(z)


class Discriminator(nn.Module):
    def __init__(self):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(IMG_DIM, 128), nn.LeakyReLU(0.2),
            nn.Linear(128, 1),
        )

    def forward(self, x): return self.net(x)


def main(steps: int = 500, batch: int = 64):
    G, D = Generator().to(DEVICE), Discriminator().to(DEVICE)
    opt_g = torch.optim.Adam(G.parameters(), lr=2e-4)
    opt_d = torch.optim.Adam(D.parameters(), lr=2e-4)
    bce = nn.BCEWithLogitsLoss()

    client = TrainDashClient()
    run = client.create_run(name="gan-mnist-synthetic", framework="pytorch", task_type="generation")
    print(f"Watch live at: {run.dashboard_url}")

    try:
        for step in range(1, steps + 1):
            real = fake_data(batch).to(DEVICE)
            z = torch.randn(batch, LATENT_DIM, device=DEVICE)
            fake = G(z)

            # D update: real → 1, fake → 0
            d_real = D(real)
            d_fake = D(fake.detach())
            d_loss = bce(d_real, torch.ones_like(d_real)) + bce(d_fake, torch.zeros_like(d_fake))
            opt_d.zero_grad(); d_loss.backward(); opt_d.step()

            # G update: fool D
            d_fake_for_g = D(fake)
            g_loss = bce(d_fake_for_g, torch.ones_like(d_fake_for_g))
            opt_g.zero_grad(); g_loss.backward(); opt_g.step()

            # D accuracy on real vs fake (rough)
            d_acc = ((d_real > 0).float().mean() + (d_fake < 0).float().mean()).item() / 2

            run.log(
                step=step,
                total_steps=steps,
                generator_loss=float(g_loss.item()),
                discriminator_loss=float(d_loss.item()),
                discriminator_accuracy=float(d_acc),
            )
            if step % 50 == 0:
                print(f"step {step:4d} | g_loss={g_loss.item():.4f} d_loss={d_loss.item():.4f} d_acc={d_acc:.3f}")

        run.complete(summary=f"Final g_loss={g_loss.item():.4f} d_loss={d_loss.item():.4f}")
    except Exception as e:
        run.error(str(e))
        raise


if __name__ == "__main__":
    main()
