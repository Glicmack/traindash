"""LoRA fine-tune of gpt2 (small) via HuggingFace PEFT.

Uses the `tiny_shakespeare` subset so it runs on CPU in a few minutes.
Streams train_loss, eval_loss, and perplexity as a custom metric.

Requirements:
    pip install "transformers>=4.30" peft "datasets>=2.14" torch
Run:
    python examples/lora_gpt2.py
"""
import math

from traindash import TrainDashClient


def main():
    from datasets import load_dataset
    from peft import LoraConfig, TaskType, get_peft_model
    from transformers import (
        AutoModelForCausalLM, AutoTokenizer, DataCollatorForLanguageModeling,
        Trainer, TrainerCallback, TrainingArguments,
    )

    MODEL = "sshleifer/tiny-gpt2"  # tiny, CPU-friendly
    tok = AutoTokenizer.from_pretrained(MODEL)
    if tok.pad_token is None:
        tok.pad_token = tok.eos_token
    base = AutoModelForCausalLM.from_pretrained(MODEL)

    lora = LoraConfig(
        task_type=TaskType.CAUSAL_LM,
        r=4, lora_alpha=16, lora_dropout=0.05,
        target_modules=["c_attn"],
    )
    model = get_peft_model(base, lora)
    model.print_trainable_parameters()

    # Use wikitext-2 raw as a small, reliable text corpus.
    ds = load_dataset("wikitext", "wikitext-2-raw-v1")
    train_ds = ds["train"].filter(lambda x: len(x["text"]) > 20).select(range(500))
    eval_ds = ds["validation"].filter(lambda x: len(x["text"]) > 20).select(range(100))

    def tokenize(batch):
        out = tok(batch["text"], truncation=True, padding="max_length", max_length=64)
        out["labels"] = out["input_ids"]
        return out

    train_ds = train_ds.map(tokenize, batched=True, remove_columns=["text"])
    eval_ds = eval_ds.map(tokenize, batched=True, remove_columns=["text"])

    client = TrainDashClient()
    run = client.create_run(name="lora-tiny-gpt2-shakespeare", framework="huggingface",
                            task_type="generation", tags=["lora", "peft"])
    print(f"Watch live at: {run.dashboard_url}")

    class Cb(TrainerCallback):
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
                body["custom_metrics"] = {"perplexity": math.exp(float(logs["eval_loss"]))}
            if "learning_rate" in logs:
                body["learning_rate"] = float(logs["learning_rate"])
            run._post(f"/api/external/{run.run_id}/metric", body)

    args = TrainingArguments(
        output_dir="./_lora_out",
        num_train_epochs=1,
        per_device_train_batch_size=4,
        per_device_eval_batch_size=8,
        eval_strategy="steps",
        eval_steps=50,
        logging_strategy="steps",
        logging_steps=20,
        learning_rate=3e-4,
        report_to=[],
        disable_tqdm=False,
    )

    try:
        trainer = Trainer(
            model=model, args=args,
            train_dataset=train_ds, eval_dataset=eval_ds,
            data_collator=DataCollatorForLanguageModeling(tok, mlm=False),
            callbacks=[Cb()],
        )
        trainer.train()
        res = trainer.evaluate()
        run.complete(summary=f"Final eval_loss={res.get('eval_loss', 0):.4f}")
    except Exception as e:
        run.error(str(e))
        raise


if __name__ == "__main__":
    main()
