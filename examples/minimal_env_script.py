"""Minimal demo: reads TRAINDASH_* env vars via traindash.run_from_env().

Run with:
    traindash run examples/minimal_env_script.py
"""
import math
import time

import traindash

run = traindash.run_from_env()
if run is None:
    print("Not running under `traindash run` — exiting.")
    raise SystemExit(0)

for step in range(1, 31):
    train_loss = math.exp(-step / 10)
    val_loss = train_loss + 0.05
    run.log(
        step=step,
        total_steps=30,
        train_loss=train_loss,
        val_loss=val_loss,
        val_accuracy=1 - val_loss / 2,
    )
    print(f"step {step:2d}: train_loss={train_loss:.4f}")
    time.sleep(0.1)

run.complete(summary="minimal demo done")
