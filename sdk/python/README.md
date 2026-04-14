# traindash — Python SDK

Stream ML training metrics to a live [TrainDash](../../) dashboard in 3 lines of code.

## Install

```bash
pip install -e .
```

## Usage

### Create a new run from code

```python
from traindash import TrainDashClient

client = TrainDashClient(base_url="http://localhost:8000")
run = client.create_run(name="my-experiment", framework="pytorch", task_type="classification")

print(f"Watch live at: {run.dashboard_url}")

for step in range(1, 51):
    # ... your training step ...
    run.log(
        step=step,
        total_steps=50,
        train_loss=train_loss,
        val_loss=val_loss,
        val_accuracy=val_acc,
        # any extra kwargs become custom metrics with their own chart:
        f1_score=f1,
        precision=prec,
    )

run.complete(summary="Best val acc: 0.94")
# Optionally upload the trained model file:
run.upload_model("./model.pt")
```

### Attach to a run created in the UI

Use this if you clicked "Create Run" in the `/connect` page and want to paste the values
into your script.

```python
from traindash import TrainDashClient

client = TrainDashClient(base_url="http://localhost:8000")
run = client.attach(run_id="run_abc123", api_key="tdash_sk_...")
run.log(step=1, total_steps=50, train_loss=0.8)
```

## Standard metric keys

Any of these kwargs to `run.log()` are recognized and get a dedicated panel:

- `total_steps` — enables progress bar with ETA
- `train_loss`, `val_loss` — loss curve panel
- `train_accuracy`, `val_accuracy` — accuracy curve panel (values in [0, 1])
- `learning_rate`
- `confusion_matrix` — 2D list of ints → heatmap
- `feature_importance` — `dict[str, float]` → horizontal bar
- `predictions_vs_actual` — `{"predicted": [...], "actual": [...]}` → scatter plot (regression)

Any other numeric kwarg (`f1_score`, `reward`, `generator_loss`, etc.) goes into
`custom_metrics` and automatically gets its own live line chart — no frontend changes.

## Error handling

The SDK is designed to be non-fatal for your training job. Network failures or
dashboard-side errors trigger a single `RuntimeWarning` and then no-op silently
for subsequent calls, so a flaky dashboard never crashes your training loop.
