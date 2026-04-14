"""PyTorch CNN on MNIST — streams live metrics via the traindash SDK.

Requirements:
    pip install -e ./sdk/python   # the traindash SDK
    pip install torch torchvision

Run (with the TrainDash backend up):
    python examples/pytorch_mnist.py
"""
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader
from torchvision import datasets, transforms

from traindash import TrainDashClient

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")


class SimpleCNN(nn.Module):
    def __init__(self):
        super().__init__()
        self.conv1 = nn.Conv2d(1, 16, 3, padding=1)
        self.conv2 = nn.Conv2d(16, 32, 3, padding=1)
        self.pool = nn.MaxPool2d(2)
        self.fc1 = nn.Linear(32 * 7 * 7, 64)
        self.fc2 = nn.Linear(64, 10)

    def forward(self, x):
        x = self.pool(F.relu(self.conv1(x)))
        x = self.pool(F.relu(self.conv2(x)))
        x = x.flatten(1)
        x = F.relu(self.fc1(x))
        return self.fc2(x)


def main(epochs: int = 5, batch_size: int = 128):
    tf = transforms.Compose([transforms.ToTensor(), transforms.Normalize((0.1307,), (0.3081,))])
    train_ds = datasets.MNIST("./_data", train=True, download=True, transform=tf)
    test_ds = datasets.MNIST("./_data", train=False, download=True, transform=tf)
    train_loader = DataLoader(train_ds, batch_size=batch_size, shuffle=True, num_workers=0)
    test_loader = DataLoader(test_ds, batch_size=batch_size, num_workers=0)

    model = SimpleCNN().to(DEVICE)
    optim = torch.optim.Adam(model.parameters(), lr=1e-3)
    crit = nn.CrossEntropyLoss()

    client = TrainDashClient(base_url="http://localhost:8000")
    run = client.create_run(name="mnist-cnn", framework="pytorch", task_type="classification")
    print(f"Watch live at: {run.dashboard_url}")

    try:
        for epoch in range(1, epochs + 1):
            model.train()
            train_loss, correct, total = 0.0, 0, 0
            for X, y in train_loader:
                X, y = X.to(DEVICE), y.to(DEVICE)
                optim.zero_grad()
                logits = model(X)
                loss = crit(logits, y)
                loss.backward()
                optim.step()
                train_loss += float(loss.item()) * X.size(0)
                correct += (logits.argmax(1) == y).sum().item()
                total += X.size(0)
            train_loss /= total
            train_acc = correct / total

            model.eval()
            val_loss, correct, total = 0.0, 0, 0
            with torch.no_grad():
                for X, y in test_loader:
                    X, y = X.to(DEVICE), y.to(DEVICE)
                    logits = model(X)
                    val_loss += float(crit(logits, y).item()) * X.size(0)
                    correct += (logits.argmax(1) == y).sum().item()
                    total += X.size(0)
            val_loss /= total
            val_acc = correct / total

            run.log(
                step=epoch,
                total_steps=epochs,
                train_loss=train_loss,
                val_loss=val_loss,
                train_accuracy=train_acc,
                val_accuracy=val_acc,
                learning_rate=optim.param_groups[0]["lr"],
            )
            print(f"epoch {epoch} | train_loss={train_loss:.4f} val_acc={val_acc:.4f}")

        run.complete(summary=f"Final val_acc={val_acc:.4f}")
    except Exception as e:
        run.error(str(e))
        raise


if __name__ == "__main__":
    main()
