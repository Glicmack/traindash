"""Bare-minimum example: no SDK, just stdlib + requests. Proves the API works.

Run this while the TrainDash backend is up, then open the printed dashboard URL.
"""
import math
import time

import requests

BASE = "http://localhost:8000"


def main():
    # 1. Create a run.
    r = requests.post(f"{BASE}/api/external/create", json={
        "name": "raw_requests_demo",
        "framework": "other",
        "task_type": "classification",
        "tags": ["demo", "no-sdk"],
    })
    r.raise_for_status()
    body = r.json()
    run_id, api_key = body["run_id"], body["api_key"]
    headers = {"Authorization": f"Bearer {api_key}"}
    print(f"Watch live at: {BASE.replace('8000', '3000')}/dashboard/{run_id}")

    # 2. Simulate 50 steps of training, push metrics + a custom metric.
    TOTAL = 50
    for step in range(1, TOTAL + 1):
        train_loss = 1.5 * math.exp(-step / 15) + 0.05
        val_loss = train_loss + 0.08 + 0.03 * math.sin(step / 3)
        val_acc = 1.0 - val_loss / 2
        f1 = val_acc - 0.02
        requests.post(f"{BASE}/api/external/{run_id}/metric", headers=headers, json={
            "step": step,
            "total_steps": TOTAL,
            "train_loss": train_loss,
            "val_loss": val_loss,
            "val_accuracy": val_acc,
            "train_accuracy": val_acc + 0.02,
            "learning_rate": 0.001,
            "custom_metrics": {"f1_score": f1, "precision": f1 + 0.01},
        })
        print(f"step {step:2d} | train_loss={train_loss:.3f} val_acc={val_acc:.3f}")
        time.sleep(0.3)

    # 3. Mark complete.
    requests.post(f"{BASE}/api/external/{run_id}/complete", headers=headers,
                  json={"summary": "Demo complete."})
    print("Done.")


if __name__ == "__main__":
    main()
