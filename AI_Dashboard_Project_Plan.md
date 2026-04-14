# Real-time AI Dashboard — Complete Project Plan

**Project:** ML Training Dashboard with Real-time Monitoring
**Author:** Prince Vekariya (GLICMACK)
**Stack:** Python · PyTorch · FastAPI · WebSocket · Next.js · Recharts · Tailwind CSS
**Deploy:** Vercel (frontend) + Railway/Render (backend)

---

## 1. What You're Building

A web dashboard where users can:

1. **Upload a dataset** (CSV) through the browser
2. **Configure a model** — pick architecture (MLP, CNN, Logistic Regression), set hyperparameters (learning rate, epochs, batch size)
3. **Start training** — backend trains a real PyTorch model on the uploaded data
4. **Watch live metrics** — loss curves, accuracy, confusion matrix, feature importance, all updating in real-time via WebSocket
5. **Compare runs** — save past training runs and overlay their metrics
6. **Download the model** — export the trained `.pt` file

This is NOT a toy demo with fake data. Real PyTorch training happens on the backend. The frontend streams every epoch's metrics live.

---

## 2. Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    FRONTEND (Next.js)                    │
│                                                         │
│  Upload CSV ──► Configure Model ──► Train ──► Dashboard │
│                                                         │
│  Components:                                            │
│  • DataUploader (drag & drop CSV)                       │
│  • ModelConfigurator (architecture, hyperparams)         │
│  • TrainingDashboard (live charts)                       │
│  │  ├── LossCurve (Recharts line chart)                 │
│  │  ├── AccuracyCurve (Recharts line chart)             │
│  │  ├── ConfusionMatrix (heatmap)                       │
│  │  ├── FeatureImportance (bar chart)                   │
│  │  ├── EpochProgress (progress bar + stats)            │
│  │  └── RunComparison (overlay past runs)               │
│  • RunHistory (list of saved runs)                      │
│                                                         │
│  WebSocket ◄────────────────────────────────────────┐   │
└────────────────────────┬────────────────────────────┘   │
                         │ REST + WS                      │
┌────────────────────────▼────────────────────────────┐   │
│                  BACKEND (FastAPI)                   │   │
│                                                     │   │
│  REST Endpoints:                                    │   │
│  • POST /api/upload      → ingest CSV, return stats │   │
│  • POST /api/train       → start training job       │   │
│  • GET  /api/runs        → list past runs           │   │
│  • GET  /api/runs/{id}   → get run details/metrics  │   │
│  • GET  /api/runs/{id}/model → download .pt file    │   │
│                                                     │   │
│  WebSocket:                                         │   │
│  • WS /ws/train/{job_id} → streams epoch metrics ───┘   │
│                                                         │
│  Training Engine:                                       │
│  • DataProcessor (pandas → PyTorch DataLoader)          │
│  • ModelFactory (creates MLP/CNN/LogReg)                │
│  • Trainer (training loop, emits metrics per epoch)     │
│  • MetricsCollector (loss, acc, confusion, features)    │
│                                                         │
│  Storage:                                               │
│  • SQLite (run metadata) or just JSON files             │
│  • /uploads/ (CSV files)                                │
│  • /models/ (saved .pt files)                           │
│  • /runs/ (metrics JSON per run)                        │
└─────────────────────────────────────────────────────────┘
```

---

## 3. File Structure

```
ai-training-dashboard/
│
├── backend/
│   ├── main.py                    # FastAPI app entry point
│   ├── requirements.txt           # Python dependencies
│   │
│   ├── api/
│   │   ├── __init__.py
│   │   ├── routes.py              # REST endpoints (/upload, /train, /runs)
│   │   └── websocket.py           # WebSocket handler (/ws/train/{job_id})
│   │
│   ├── training/
│   │   ├── __init__.py
│   │   ├── data_processor.py      # CSV → cleaned DataFrame → DataLoader
│   │   ├── models.py              # PyTorch model definitions (MLP, CNN, LogReg)
│   │   ├── trainer.py             # Training loop with metric emission
│   │   └── metrics.py             # Confusion matrix, feature importance, etc.
│   │
│   ├── storage/
│   │   ├── __init__.py
│   │   └── run_store.py           # Save/load runs (JSON-based, simple)
│   │
│   ├── uploads/                   # Uploaded CSV files
│   ├── models/                    # Saved .pt model files
│   └── runs/                      # Run metadata + metrics JSON
│
├── frontend/
│   ├── package.json
│   ├── next.config.js
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   │
│   ├── public/
│   │   └── favicon.ico
│   │
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx         # Root layout
│   │   │   ├── page.tsx           # Landing / upload page
│   │   │   ├── train/
│   │   │   │   └── page.tsx       # Model config + training page
│   │   │   ├── dashboard/
│   │   │   │   └── [jobId]/
│   │   │   │       └── page.tsx   # Live training dashboard
│   │   │   └── history/
│   │   │       └── page.tsx       # Past runs list + comparison
│   │   │
│   │   ├── components/
│   │   │   ├── DataUploader.tsx           # Drag-and-drop CSV upload
│   │   │   ├── DataPreview.tsx            # Show first rows + column stats
│   │   │   ├── ModelConfigurator.tsx       # Architecture + hyperparams form
│   │   │   ├── TrainingDashboard.tsx       # Main dashboard layout
│   │   │   ├── charts/
│   │   │   │   ├── LossCurve.tsx          # Real-time loss line chart
│   │   │   │   ├── AccuracyCurve.tsx      # Real-time accuracy chart
│   │   │   │   ├── ConfusionMatrix.tsx    # Heatmap grid
│   │   │   │   ├── FeatureImportance.tsx  # Horizontal bar chart
│   │   │   │   ├── EpochProgress.tsx      # Progress bar + current stats
│   │   │   │   └── RunComparison.tsx      # Overlay multiple runs
│   │   │   ├── RunHistory.tsx             # List of past training runs
│   │   │   └── ui/                        # Shared UI components
│   │   │       ├── Button.tsx
│   │   │       ├── Card.tsx
│   │   │       ├── Select.tsx
│   │   │       └── Slider.tsx
│   │   │
│   │   ├── hooks/
│   │   │   ├── useWebSocket.ts    # WebSocket connection + reconnect logic
│   │   │   └── useTrainingMetrics.ts  # State management for live metrics
│   │   │
│   │   ├── lib/
│   │   │   ├── api.ts             # REST API client functions
│   │   │   └── types.ts           # TypeScript interfaces
│   │   │
│   │   └── styles/
│   │       └── globals.css        # Tailwind + custom styles
│   │
│   └── .env.local                 # NEXT_PUBLIC_API_URL=http://localhost:8000
│
├── README.md                      # Project overview + screenshots + how to run
├── .gitignore
└── docker-compose.yml             # Optional: run both services together
```

---

## 4. Backend Details

### 4.1 Dependencies (`requirements.txt`)

```
fastapi==0.115.0
uvicorn[standard]==0.30.0
websockets==13.0
python-multipart==0.0.9
torch==2.3.0
torchvision==0.18.0
pandas==2.2.0
numpy==1.26.0
scikit-learn==1.5.0
pydantic==2.8.0
aiofiles==24.1.0
```

### 4.2 Core Models (`training/models.py`)

Define three PyTorch architectures the user can choose from:

```python
# 1. MultiLayerPerceptron — works for any tabular data
class MLP(nn.Module):
    # Input: n_features → Hidden layers (configurable) → n_classes
    # User configures: hidden_sizes (list), dropout_rate
    # Activation: ReLU + BatchNorm between layers

# 2. TabularCNN — 1D CNN for tabular data (unique differentiator)
class TabularCNN(nn.Module):
    # Reshapes tabular data into 1D signal, applies Conv1d layers
    # User configures: n_filters, kernel_size
    # Shows you understand CNNs beyond just image classification

# 3. LogisticRegression — simple baseline
class LogisticRegression(nn.Module):
    # Single linear layer → good for comparison
    # Always include a simple baseline — shows ML maturity
```

### 4.3 Training Loop (`training/trainer.py`)

This is the heart of the project. Key design:

```python
class Trainer:
    async def train(self, config, data, websocket):
        model = ModelFactory.create(config)
        optimizer = torch.optim.Adam(model.parameters(), lr=config.learning_rate)
        criterion = nn.CrossEntropyLoss()

        for epoch in range(config.epochs):
            # --- Training step ---
            train_loss, train_acc = self._train_epoch(model, train_loader, ...)

            # --- Validation step ---
            val_loss, val_acc, confusion, predictions = self._validate(model, val_loader, ...)

            # --- Compute feature importance (gradient-based) ---
            importance = self._compute_feature_importance(model, val_loader)

            # --- Emit metrics via WebSocket ---
            await websocket.send_json({
                "type": "epoch_update",
                "epoch": epoch + 1,
                "total_epochs": config.epochs,
                "metrics": {
                    "train_loss": train_loss,
                    "val_loss": val_loss,
                    "train_accuracy": train_acc,
                    "val_accuracy": val_acc,
                    "confusion_matrix": confusion.tolist(),
                    "feature_importance": importance,
                    "learning_rate": optimizer.param_groups[0]['lr'],
                    "timestamp": time.time()
                }
            })

            # Small delay so frontend can render smoothly
            await asyncio.sleep(0.1)

        # --- Training complete ---
        model_path = self._save_model(model, job_id)
        await websocket.send_json({
            "type": "training_complete",
            "model_path": model_path,
            "final_metrics": { ... }
        })
```

### 4.4 Data Processor (`training/data_processor.py`)

```python
class DataProcessor:
    def process(self, csv_path: str, target_column: str):
        """
        1. Read CSV with pandas
        2. Auto-detect column types (numeric vs categorical)
        3. Handle missing values (mean for numeric, mode for categorical)
        4. Encode categorical columns (LabelEncoder)
        5. Normalize numeric features (StandardScaler)
        6. Split into train/val (80/20)
        7. Create PyTorch DataLoaders
        8. Return: train_loader, val_loader, feature_names, class_names, stats
        """
```

### 4.5 WebSocket Message Protocol

Messages sent from backend → frontend:

```jsonc
// During training — sent every epoch
{
  "type": "epoch_update",
  "epoch": 5,
  "total_epochs": 50,
  "metrics": {
    "train_loss": 0.4523,
    "val_loss": 0.5102,
    "train_accuracy": 0.8234,
    "val_accuracy": 0.7891,
    "confusion_matrix": [[45, 5], [8, 42]],
    "feature_importance": {
      "age": 0.32,
      "income": 0.28,
      "education": 0.21,
      "hours_per_week": 0.19
    },
    "learning_rate": 0.001,
    "timestamp": 1713100000.123
  }
}

// Training complete
{
  "type": "training_complete",
  "model_path": "/api/runs/run_abc123/model",
  "final_metrics": { ... },
  "training_time_seconds": 45.2
}

// Error
{
  "type": "error",
  "message": "CUDA out of memory. Try reducing batch size."
}
```

### 4.6 REST API Endpoints

| Method | Endpoint | Request | Response |
|--------|----------|---------|----------|
| `POST` | `/api/upload` | `multipart/form-data` with CSV file | `{ dataset_id, columns, rows, preview, stats }` |
| `POST` | `/api/train` | `{ dataset_id, target_column, model_type, hyperparams }` | `{ job_id }` (connect to `/ws/train/{job_id}`) |
| `GET` | `/api/runs` | — | `[{ run_id, model_type, dataset, final_accuracy, created_at }]` |
| `GET` | `/api/runs/{id}` | — | Full run details + all epoch metrics |
| `GET` | `/api/runs/{id}/model` | — | Download `.pt` file |
| `DELETE` | `/api/runs/{id}` | — | Delete a run |

---

## 5. Frontend Details

### 5.1 Dependencies (`package.json` key deps)

```json
{
  "dependencies": {
    "next": "14.x",
    "react": "18.x",
    "recharts": "^2.12.0",
    "tailwindcss": "^3.4.0",
    "lucide-react": "^0.400.0",
    "clsx": "^2.1.0",
    "framer-motion": "^11.0.0"
  }
}
```

### 5.2 Page Flow

```
/ (Upload Page)
  User drags CSV → sees preview (first 5 rows, column types, basic stats)
  Clicks "Configure Training →"

/train
  Selects target column from dropdown
  Picks model architecture (MLP / TabularCNN / LogisticRegression)
  Sets hyperparameters via sliders:
    • Learning rate: 0.0001 – 0.1 (log scale)
    • Epochs: 10 – 500
    • Batch size: 16 / 32 / 64 / 128 / 256
    • Hidden layers (MLP): add/remove layers, set sizes
    • Dropout: 0.0 – 0.5
  Clicks "Start Training →"

/dashboard/[jobId]
  WebSocket connects → live metrics stream in
  Dashboard shows 6 panels:
    ┌──────────────┬──────────────┐
    │  Loss Curve   │  Accuracy    │
    │  (train+val)  │  (train+val) │
    ├──────────────┼──────────────┤
    │  Confusion    │  Feature     │
    │  Matrix       │  Importance  │
    ├──────────────┴──────────────┤
    │  Epoch Progress Bar          │
    │  Current LR │ Time Elapsed   │
    └──────────────────────────────┘
  When training completes:
    → Show final summary card
    → "Download Model" button
    → "Train Again" button
    → "Compare with Past Runs" button

/history
  List of all past runs with key stats
  Select 2+ runs → overlay their loss/accuracy curves
  Delete old runs
```

### 5.3 WebSocket Hook (`hooks/useWebSocket.ts`)

```typescript
// Key features:
// 1. Auto-reconnect with exponential backoff
// 2. Parse incoming messages and update state
// 3. Connection status indicator (connecting/connected/error)
// 4. Clean disconnect on unmount

interface TrainingMetrics {
  epoch: number;
  totalEpochs: number;
  trainLoss: number;
  valLoss: number;
  trainAccuracy: number;
  valAccuracy: number;
  confusionMatrix: number[][];
  featureImportance: Record<string, number>;
  learningRate: number;
}

function useTrainingWebSocket(jobId: string) {
  // Returns:
  // - metrics: TrainingMetrics[] (array of all epochs so far)
  // - currentEpoch: number
  // - status: 'connecting' | 'training' | 'complete' | 'error'
  // - finalMetrics: object | null
}
```

### 5.4 Chart Components

**LossCurve.tsx** — Recharts `<LineChart>` with two lines (train loss, val loss). X-axis = epoch, Y-axis = loss. Animates as new data arrives. Show grid, legend, tooltip on hover.

**AccuracyCurve.tsx** — Same structure but for accuracy. Y-axis 0–100%. Highlight best validation accuracy with a dot + annotation.

**ConfusionMatrix.tsx** — Grid of colored cells. Intensity = count. Show labels on axes (class names). Tooltip shows count + percentage. Rebuild every epoch with the latest data.

**FeatureImportance.tsx** — Horizontal bar chart. Sorted descending. Updates each epoch. Shows which input features the model relies on most.

**EpochProgress.tsx** — Progress bar (epoch/total), current loss, current accuracy, elapsed time, estimated time remaining.

**RunComparison.tsx** — Select past runs from dropdown. Overlay their loss/accuracy curves on the same chart with different colors. Great for comparing architectures or hyperparameters.

---

## 6. Design Direction

**Aesthetic:** Dark, technical, command-center feel. Think Bloomberg Terminal meets modern dev tools.

- **Background:** Near-black (`#0a0a0f`) with subtle grid pattern
- **Cards:** Dark glass panels (`rgba(255,255,255,0.03)`) with thin border (`rgba(255,255,255,0.08)`)
- **Accent color:** Electric cyan (`#00e5ff`) for charts, progress bars, active elements
- **Secondary accent:** Warm amber (`#ffab00`) for validation metrics (so train vs val are visually distinct)
- **Typography:** `JetBrains Mono` for numbers/metrics, `Space Grotesk` for headings (or `Outfit`)
- **Charts:** Dark backgrounds, glowing lines with drop-shadow, smooth animations
- **Status indicators:** Pulsing green dot when training is live

---

## 7. Build Order (for Claude Code)

Follow this exact order. Each step is a working checkpoint.

### Step 1: Backend Core (Day 1)

```
Build the FastAPI backend with:
- main.py with CORS setup
- POST /api/upload endpoint (accept CSV, return column info + preview)
- DataProcessor class that reads CSV, detects types, handles missing values
- Test with a sample CSV (use Iris or Titanic dataset)
```

### Step 2: PyTorch Models + Trainer (Day 1–2)

```
Build the training engine:
- Three model classes: MLP, TabularCNN, LogisticRegression
- ModelFactory to create models from config
- Trainer class with synchronous training loop first (no WebSocket yet)
- MetricsCollector: loss, accuracy, confusion matrix, feature importance
- Test: train MLP on Iris dataset, print metrics per epoch
```

### Step 3: WebSocket Integration (Day 2)

```
Add real-time streaming:
- WebSocket endpoint at /ws/train/{job_id}
- Modify Trainer to be async + emit metrics via WebSocket each epoch
- POST /api/train endpoint that starts training in background task
- RunStore class to save completed runs as JSON files
- GET /api/runs and GET /api/runs/{id} endpoints
- Test with websocat or a simple WS client
```

### Step 4: Frontend — Upload + Config Pages (Day 3)

```
Build the Next.js frontend:
- Landing page with drag-and-drop CSV uploader
- DataPreview component showing first rows + stats
- /train page with model configurator
  - Target column selector
  - Model architecture dropdown
  - Hyperparameter sliders
- Wire up to backend REST API
- Test the full upload → configure flow
```

### Step 5: Frontend — Live Dashboard (Day 3–4)

```
Build the training dashboard:
- useWebSocket hook with auto-reconnect
- useTrainingMetrics hook for state management
- TrainingDashboard layout (6-panel grid)
- LossCurve chart (Recharts LineChart, animated)
- AccuracyCurve chart
- EpochProgress bar
- Wire it all together: click "Start Training" → redirect to dashboard → watch live
```

### Step 6: Frontend — Confusion Matrix + Feature Importance (Day 4)

```
Add the remaining chart components:
- ConfusionMatrix heatmap (can be a custom grid with colored cells)
- FeatureImportance horizontal bar chart
- Both update live with each epoch's data
- Training complete state: show summary card + download button
```

### Step 7: Run History + Comparison (Day 5)

```
Build the history and comparison features:
- /history page listing all past runs
- RunHistory component with key stats per run
- RunComparison: select 2+ runs, overlay loss/accuracy curves
- Model download endpoint + frontend button
```

### Step 8: Polish + Deploy (Day 5–6)

```
Final polish:
- Error handling (bad CSV, training failures, WS disconnect)
- Loading states and animations
- Responsive layout (works on mobile)
- Dark theme consistency
- Add sample datasets (Iris, Titanic, Wine) as one-click options
- Write README with screenshots

Deploy:
- Frontend → Vercel (connect GitHub repo, set NEXT_PUBLIC_API_URL)
- Backend → Railway or Render (free tier, set Python buildpack)
- Or both via Docker Compose for portfolio demo
```

---

## 8. Sample Datasets to Include

Bundle these so anyone visiting the demo can try it immediately without uploading:

| Dataset | Rows | Features | Classes | Good For |
|---------|------|----------|---------|----------|
| Iris | 150 | 4 | 3 | Quick demo, fast training |
| Titanic | 891 | 7 (cleaned) | 2 | Mixed types, real-world |
| Wine Quality | 1599 | 11 | 6 | Multi-class, more features |
| Heart Disease | 303 | 13 | 2 | Medical AI demo, impressive |

Include cleaned versions in `backend/sample_datasets/` so users can click "Try with Iris" instead of uploading.

---

## 9. README Template

Write this README for the GitHub repo:

```markdown
# 🧠 AI Training Dashboard — Real-time ML Model Training & Visualization

Train PyTorch models on your data and watch live metrics stream to your browser.

[SCREENSHOT / GIF of dashboard with live charts]

## Features
- Upload any CSV dataset
- Choose from 3 architectures: MLP, 1D CNN, Logistic Regression
- Configure hyperparameters with intuitive sliders
- Watch training live: loss curves, accuracy, confusion matrix, feature importance
- Compare multiple training runs side-by-side
- Download trained models (.pt)
- Includes sample datasets to try instantly

## Tech Stack
Python · PyTorch · FastAPI · WebSocket · Next.js · Recharts · Tailwind CSS

## Quick Start

### Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

### Frontend
cd frontend
npm install
npm run dev

Open http://localhost:3000

## Architecture
[Link to architecture diagram or include the ASCII one from this doc]

## Screenshots
[Loss curves streaming live]
[Confusion matrix updating]
[Run comparison view]

## Author
Prince Vekariya — AI Engineer
GitHub: @Glicmack | LinkedIn: [link] | Portfolio: princevekariya.com
```

---

## 10. Portfolio Impact

When this is done, add it to your branding action plan:

**Website:** Add as Project #4 with a hero screenshot of the live dashboard
**LinkedIn post:** "I built a real-time ML dashboard where you can train PyTorch models and watch them learn. Here's a 30-second demo..." + screen recording
**Upwork profile:** Add to portfolio section — this shows you understand the FULL ML lifecycle
**GitHub:** Pin this repo — it demonstrates backend, frontend, ML, and real-time systems

This project positions you as someone who doesn't just call APIs — you understand what's happening under the hood.

---

## 11. Stretch Goals (After Core is Done)

Once the base project works, consider these upgrades:

1. **Learning rate scheduler** — show LR changes on the chart
2. **Early stopping** — auto-stop when val loss plateaus
3. **Hyperparameter search** — run multiple configs, show comparison
4. **GPU detection** — auto-use CUDA if available, show device on UI
5. **Export to ONNX** — more portable model format
6. **Batch prediction** — upload new CSV, run inference with trained model
7. **Training logs** — scrollable terminal-style log panel
8. **Email notification** — send email when long training completes

---

*Now open Claude Code and start building. Step 1 first. Ship it.*
