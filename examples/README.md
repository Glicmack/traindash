# TrainDash example scripts

Each script streams metrics to a running TrainDash dashboard. They're kept in
dependency isolation — install only what the example you want to run needs.

## Prerequisites

1. Run the TrainDash backend (`cd backend && uvicorn main:app --reload --port 8000`).
2. Install the SDK: `pip install -e ./sdk/python` (from repo root).

## Examples

| Script | What it does | Install |
|---|---|---|
| `raw_requests.py` | 50 synthetic steps via `requests.post()` — no SDK, proves the API. | `pip install requests` |
| `pytorch_mnist.py` | 5 epochs of a small CNN on MNIST. | `pip install torch torchvision` |
| `sklearn_classifier.py` | 80 trees of GradientBoosting on breast-cancer, one metric per tree. | `pip install scikit-learn numpy` |
| `tensorflow_cifar.py` | 3 epochs of a tiny CNN on CIFAR-10 via a Keras Callback. | `pip install tensorflow` |
| `huggingface_finetune.py` | Fine-tune `prajjwal1/bert-tiny` on SST-2 via TrainerCallback. | `pip install "transformers>=4.30" "datasets>=2.14" torch` |

Each script prints its dashboard URL — open it in your browser to watch live.
