# Contributing / Development

## Local setup (full stack)

You need three things running concurrently for the full dev experience:

```bash
# Terminal 1 — backend
cd backend
py -3.11 -m venv .venv
.venv/Scripts/activate          # Windows; on macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# Terminal 2 — frontend
cd frontend
npm install
npm run dev                     # http://localhost:3000

# Terminal 3 — SDK (only if you'll run example scripts)
cd backend && .venv/Scripts/activate
pip install -e ../sdk/python
```

## Repository layout

```
backend/                 FastAPI + PyTorch
  core/                  MetricBroker, MediaStore, SystemMetricsCollector, auth, schemas
  api/                   routes (built-in), external, media, runs, websocket
  training/              data_processor, models, trainer, metrics
  storage/               run_store (JSON-on-disk)
  sample_datasets/       Iris, Wine, Titanic, breast cancer, California housing
  uploads/, runs/, models/, media/    runtime state (gitignored, .gitkeep only)

frontend/                Next.js 14 + Tailwind + Recharts
  src/app/               page routes
  src/components/        UI + chart components
  src/hooks/             useWebSocket, useTrainingMetrics
  src/lib/               api client, types

sdk/python/              pip-installable `traindash` package
  traindash/
    client.py            TrainDashClient + TrainRun + run_from_env
    cli.py               `traindash run script.py` wrapper
    lightning.py         PyTorch Lightning logger
    system_metrics.py    Client-side system collector

examples/                One file per framework; install deps per-example
```

## Development workflow

- **Backend changes** auto-reload via `uvicorn --reload`.
- **Frontend changes** auto-reload via `next dev`. If you rename a route directory or change `tailwind.config.ts`, restart the dev server (`Ctrl+C`, `npm run dev`).
- **SDK changes** are picked up immediately because we install with `pip install -e` (editable).
- **Type-check the frontend**: `cd frontend && npx tsc --noEmit`.

## Testing locally

There's no test suite yet. Manual smoke flow:

1. Open `http://localhost:3000`.
2. Click **Train a model** → pick **Iris** sample → **Configure training** → defaults → **Start training**. You should see the loss curve fill in over ~3 seconds and val_acc hit ~95%.
3. Open `http://localhost:3000/connect`, create a run, copy the Python SDK snippet into a new file, `pip install -e sdk/python`, run it. Dashboard should populate.
4. Run `python examples/glicmack_vae.py` — exercises image grids, video logging, system metrics in one go.

## Known issues

| Issue | Workaround |
|---|---|
| `pynvml` returns 0 GPUs intermittently from daemon thread on Windows | Server-side asyncio loop works fine; on Linux this is solid |
| `transformers >= 5.0` breaks the HF + LoRA examples | Pin `transformers==4.46.0` + install `tf-keras` if TF is also present |
| `imageio[ffmpeg]` plugin registration flaky on Windows | SDK falls back to `imageio.mimsave` via tempfile (already handled) |
| `.next` cache occasionally serves stale routes after directory renames | `rm -rf frontend/.next && npm run dev` |

## What's not built (v3 roadmap)

See [`AI_Dashboard_Project_Plan.md`](AI_Dashboard_Project_Plan.md). The big gaps:
- Hyperparameter sweeps with parallel-coordinates plot
- Artifact / model registry with versioning + lineage
- Multi-user auth + projects
- Alerts (Slack / Discord / email)
- SQLite / Postgres backend
- Remote deployment (Docker Compose for production, Nginx, HTTPS)
