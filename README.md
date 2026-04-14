# TrainDash

**A self-hosted, real-time ML training dashboard. Works with any framework.**

![Stack](https://img.shields.io/badge/stack-FastAPI%20·%20Next.js%20·%20PyTorch-00e5ff)
![License](https://img.shields.io/badge/license-MIT-blue)
![Status](https://img.shields.io/badge/status-v2.5-orange)

Stream metrics from PyTorch / TensorFlow / JAX / sklearn / HuggingFace — or train tabular models in-browser without writing code. Live loss curves, accuracy, confusion matrices, predicted-vs-actual scatter, **image and video logging**, **multi-GPU system metrics**, and **per-key custom-metric panels** that auto-render from whatever you log.

---

## Two modes of use

### Mode A — Train a model (zero setup)
Upload a CSV → pick an architecture (MLP / 1D CNN / Logistic Regression) → hit start. Classification or regression, auto-detected. The backend trains a PyTorch model and streams metrics over WebSocket.

### Mode B — Connect any training script
Your script POSTs metrics to a REST endpoint. Same dashboard, same panels, no framework coupling. Three lines of code:

```python
from traindash import TrainDashClient
run = TrainDashClient().create_run(name="my-vae", framework="pytorch", task_type="generation")
run.log(step=epoch, total_steps=50, train_loss=loss, val_accuracy=acc)
```

Or use the CLI wrapper — zero hardcoded credentials in your script:

```bash
traindash run my_training.py
# [traindash] Watch live at: http://localhost:8000/dashboard/run_abc123
```

---

## Features

| | |
|---|---|
| **Live metric streaming** | WebSocket-driven panels update each epoch. Late-joiner replay: open the dashboard mid-training and see all prior history instantly. |
| **Dynamic panels** | Loss / accuracy / confusion matrix / feature importance / predicted-vs-actual scatter / progress bar / metric history table — each appears only if relevant data is being logged. |
| **Custom metrics** | Any unrecognized numeric kwarg to `run.log()` (e.g. `f1_score`, `reward`, `generator_loss`, `perplexity`) gets its own live chart with a deterministic auto-color. |
| **Image + video logging** | `run.log_image()` for PIL / numpy / filepath; `run.log_images()` for grid layouts; `run.log_video()` encodes numpy frames to MP4. MediaGallery with step scrubber + click-to-modal. |
| **System metrics** | CPU, RAM bar, process memory/CPU, disk R/W, network ↓/↑, multi-GPU utilization / VRAM / temperature / power. Auto-attached to built-in runs; `run.enable_system_metrics()` for external scripts. |
| **Run history + comparison** | Filter by source / framework / status. Multi-select 2+ runs to overlay loss / accuracy curves with distinct colors per run. |
| **Bring your own framework** | Examples shipped for PyTorch, TensorFlow/Keras, sklearn, HuggingFace, stable-baselines3 PPO, GAN, DDPM, LoRA fine-tune. PyTorch Lightning logger as a drop-in `Trainer(logger=...)`. |
| **Self-hosted** | No account, no telemetry, runs entirely on your machine. |

---

## Quick start

### Backend (Python 3.11)

```bash
cd backend
py -3.11 -m venv .venv             # Windows: use the py launcher
.venv/Scripts/activate             # macOS / Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend (Node 18+)

```bash
cd frontend
npm install
npm run dev
```

Open <http://localhost:3000>.

### SDK (optional — for Mode B)

```bash
pip install -e ./sdk/python
```

Then in your training script:

```python
from traindash import TrainDashClient

client = TrainDashClient("http://localhost:8000")
run = client.create_run(name="my-experiment", framework="pytorch", task_type="classification")
print(f"Watch live at: {run.dashboard_url}")
run.enable_system_metrics(interval=5)

for step in range(1, 51):
    train_loss, val_acc = train_one_epoch()
    run.log(
        step=step, total_steps=50,
        train_loss=train_loss, val_accuracy=val_acc,
        # any extra kwarg auto-charts itself:
        f1_score=f1, perplexity=ppl,
    )
    if step % 5 == 0:
        run.log_image(step, "samples", generate_sample_grid())   # PIL or numpy

run.complete(summary=f"Final val_acc={val_acc:.4f}")
```

---

## Examples

Ten runnable scripts under `examples/`. Each has its own dependency island — install only what you need.

| Script | What | Install |
|---|---|---|
| `raw_requests.py` | Bare-minimum: synthetic 50-step training via plain `requests.post()`. No SDK. | `pip install requests` |
| `pytorch_mnist.py` | CNN on MNIST, 5 epochs. | `pip install torch torchvision` |
| `sklearn_classifier.py` | `GradientBoostingClassifier` on breast cancer with `staged_predict` for per-tree streaming. | `pip install scikit-learn numpy` |
| `tensorflow_cifar.py` | CIFAR-10 CNN via a Keras `Callback`. | `pip install tensorflow tf-keras` |
| `huggingface_finetune.py` | bert-tiny on SST-2 via `TrainerCallback`. | `pip install "transformers==4.46" "datasets>=2.14" torch` |
| `lora_gpt2.py` | LoRA fine-tune of tiny-gpt2 on wikitext-2 via PEFT. | `pip install transformers==4.46 peft datasets` |
| `gan_mnist.py` | Tiny GAN with two custom losses → two separate auto-charts. | `pip install torch numpy` |
| `diffusion_ddpm.py` | Tiny DDPM on synthetic 8×8 images. | `pip install torch numpy` |
| `rl_cartpole.py` | PPO on CartPole-v1 via stable-baselines3. | `pip install stable-baselines3 gymnasium` |
| `glicmack_vae.py` | VAE on synthetic eye images — drop-in template for real generative work. **Image grids + rotation videos + system metrics.** | `pip install torch numpy pillow` |
| `minimal_env_script.py` | Demonstrates the `traindash run` CLI wrapper. | (uses SDK) |

---

## Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                              Frontend                                  │
│  Next.js 14 · TypeScript · Tailwind · Recharts                         │
│                                                                        │
│  /            two-card hub (Train a model / Connect external script)   │
│  /upload      CSV uploader + sample dataset picker                     │
│  /train       Model + hyperparameter configurator                      │
│  /connect     External-run creator + tabbed code snippets              │
│  /dashboard   Universal live dashboard (dynamic panels)                │
│  /history     Run list + filters + multi-run comparison                │
│                                                                        │
│  ↑↓ WebSocket (live) + REST (history, files)                           │
└────────────────────────────────────────────────────────────────────────┘
                                  │
┌────────────────────────────────────────────────────────────────────────┐
│                              Backend                                   │
│  FastAPI · Uvicorn · PyTorch                                           │
│                                                                        │
│  core/                                                                 │
│    metric_queue.MetricBroker     per-run asyncio queue + history       │
│    media_store.MediaStore        image/video file storage              │
│    system_metrics.Collector      psutil + pynvml @ 5s cadence          │
│    auth                          Bearer-token per-run API keys         │
│    schemas                       MetricPoint + run/request models      │
│  api/                                                                  │
│    routes        /api/upload, /api/train (built-in)                    │
│    external      /api/external/* (3rd-party POST)                      │
│    media         /api/external/{id}/media + /api/runs/{id}/media       │
│    runs          /api/runs CRUD + model download                       │
│    websocket     /ws/dashboard/{run_id}                                │
│  training/                                                             │
│    data_processor   CSV → DataLoader (classification or regression)    │
│    models           MLP / TabularCNN / LogisticRegression              │
│    trainer          Async training loop, pushes to broker              │
│    metrics          Confusion / R² / MAE / feature importance          │
│  storage/                                                              │
│    run_store     JSON-on-disk runs (one file per run)                  │
└────────────────────────────────────────────────────────────────────────┘
```

---

## REST API

### Built-in mode

| Method | Path | Body |
|---|---|---|
| `POST` | `/api/upload` | multipart CSV → `{dataset_id, columns, rows, preview, stats}` |
| `POST` | `/api/train` | `{dataset_id, target_column, model_type, task_type?, hyperparams}` → `{run_id}` |
| `GET` | `/api/sample_datasets` | list bundled samples |
| `POST` | `/api/sample_datasets/{name}/load` | load a sample as a new dataset |

### External mode (Bearer auth required except `/create`)

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/api/external/create` | returns `{run_id, api_key, dashboard_url, websocket_url}` |
| `POST` | `/api/external/{run_id}/metric` | push one `MetricPoint` |
| `POST` | `/api/external/{run_id}/system` | push system-metrics sample |
| `POST` | `/api/external/{run_id}/media` | multipart image/video upload |
| `POST` | `/api/external/{run_id}/complete` | mark complete |
| `POST` | `/api/external/{run_id}/error` | report error |
| `PUT`  | `/api/external/{run_id}/model` | upload model file |

### Shared

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/runs` | list all runs (both modes) |
| `GET` | `/api/runs/{run_id}` | full run details + history |
| `GET` | `/api/runs/{run_id}/model` | download trained model |
| `GET` | `/api/runs/{run_id}/media` | list run's media items |
| `GET` | `/api/runs/{run_id}/media/file/{step}/{tag}/{filename}` | serve image/video |
| `DELETE` | `/api/runs/{run_id}` | delete run |
| `WS` | `/ws/dashboard/{run_id}` | live stream (replays history on connect) |

---

## Universal metric schema

```python
{
  "step": 5,                                  # required
  "total_steps": 50,                          # enables progress bar + ETA
  "train_loss": 0.45, "val_loss": 0.51,       # → loss curve panel
  "train_accuracy": 0.82, "val_accuracy": 0.79, # → accuracy curve panel
  "learning_rate": 0.001,
  "confusion_matrix": [[45, 5], [8, 42]],     # → confusion matrix heatmap
  "feature_importance": {"age": 0.32, ...},   # → horizontal bar chart
  "predictions_vs_actual": {                  # → scatter plot (regression)
    "predicted": [...], "actual": [...]
  },
  "custom_metrics": {                         # → one auto-colored chart per key
    "f1_score": 0.91,
    "reward": 187.3,
    "perplexity": 22.4
  }
}
```

Server fills in `timestamp`. The frontend renders panels conditionally — if a field is missing, the panel doesn't appear.

---

## Run with Docker Compose

```bash
docker compose up --build
```

Frontend on `http://localhost:3000`, backend on `http://localhost:8000`. Volumes persist runs / models / media / uploads.

---

## Honest scope

**TrainDash is good for:** solo / hobby / portfolio ML work, framework-agnostic experimentation, watching long training runs without staring at the terminal.

**TrainDash is not (yet):** a Weights & Biases replacement. Genuinely missing: hyperparameter sweeps, artifact / model versioning, multi-user auth + projects, alert / notification channels, SQLite/Postgres backend, and remote deployment scripts. See [`PROJECT_PLAN.md`](AI_Dashboard_Project_Plan.md) for the v3 roadmap.

---

## License

MIT — see [`LICENSE`](LICENSE).

## Author

Prince Vekariya — [@Glicmack](https://github.com/Glicmack)
