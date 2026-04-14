"""HuggingFace fine-tuning (tiny BERT on SST-2) — stream via TrainerCallback.

Uses a very small model (prajjwal1/bert-tiny) and a subset of the data so it
actually runs in a few minutes on CPU.

Requirements:
    pip install -e ./sdk/python
    pip install "transformers>=4.30" "datasets>=2.14" torch

Run (with the TrainDash backend up):
    python examples/huggingface_finetune.py
"""
from datasets import load_dataset
from transformers import (
    AutoModelForSequenceClassification,
    AutoTokenizer,
    Trainer,
    TrainerCallback,
    TrainingArguments,
)

from traindash import TrainDashClient

MODEL = "prajjwal1/bert-tiny"


class TrainDashCallback(TrainerCallback):
    def __init__(self, run):
        self.run = run

    def on_log(self, args, state, control, logs=None, **kw):
        if not logs:
            return
        body = {
            "step": int(state.global_step),
            "total_steps": int(state.max_steps) if state.max_steps else None,
        }
        if "loss" in logs:
            body["train_loss"] = float(logs["loss"])
        if "eval_loss" in logs:
            body["val_loss"] = float(logs["eval_loss"])
        if "eval_accuracy" in logs:
            body["val_accuracy"] = float(logs["eval_accuracy"])
        if "learning_rate" in logs:
            body["learning_rate"] = float(logs["learning_rate"])
        self.run.log(**body)


def main():
    tokenizer = AutoTokenizer.from_pretrained(MODEL)
    model = AutoModelForSequenceClassification.from_pretrained(MODEL, num_labels=2)

    ds = load_dataset("glue", "sst2")
    train_ds = ds["train"].shuffle(seed=42).select(range(1000))
    val_ds = ds["validation"].select(range(200))

    def tok(batch):
        return tokenizer(batch["sentence"], truncation=True, padding="max_length", max_length=64)

    train_ds = train_ds.map(tok, batched=True).rename_column("label", "labels")
    val_ds = val_ds.map(tok, batched=True).rename_column("label", "labels")
    cols = ["input_ids", "attention_mask", "labels"]
    train_ds.set_format(type="torch", columns=cols)
    val_ds.set_format(type="torch", columns=cols)

    args = TrainingArguments(
        output_dir="./_hf_out",
        num_train_epochs=1,
        per_device_train_batch_size=16,
        per_device_eval_batch_size=32,
        learning_rate=5e-5,
        eval_strategy="steps",
        eval_steps=20,
        logging_strategy="steps",
        logging_steps=10,
        report_to=[],
        disable_tqdm=False,
    )

    def compute_metrics(eval_pred):
        import numpy as np
        logits, labels = eval_pred
        preds = np.argmax(logits, axis=-1)
        return {"accuracy": (preds == labels).mean()}

    client = TrainDashClient(base_url="http://localhost:8000")
    run = client.create_run(name="sst2-bert-tiny", framework="huggingface", task_type="classification")
    print(f"Watch live at: {run.dashboard_url}")

    trainer = Trainer(
        model=model,
        args=args,
        train_dataset=train_ds,
        eval_dataset=val_ds,
        compute_metrics=compute_metrics,
        callbacks=[TrainDashCallback(run)],
    )

    try:
        trainer.train()
        result = trainer.evaluate()
        run.complete(summary=f"Final eval_loss={result.get('eval_loss', 0):.4f}")
    except Exception as e:
        run.error(str(e))
        raise


if __name__ == "__main__":
    main()
