"""sklearn GradientBoostingClassifier — stream per-iteration metrics via staged_predict.

Requirements:
    pip install -e ./sdk/python
    pip install scikit-learn numpy

Run (with the TrainDash backend up):
    python examples/sklearn_classifier.py
"""
import numpy as np
from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import accuracy_score, log_loss
from sklearn.model_selection import train_test_split

from traindash import TrainDashClient


def main():
    data = load_breast_cancer()
    X_train, X_val, y_train, y_val = train_test_split(
        data.data, data.target, test_size=0.2, random_state=42, stratify=data.target
    )

    N_ESTIMATORS = 80
    clf = GradientBoostingClassifier(n_estimators=N_ESTIMATORS, learning_rate=0.1, max_depth=3, random_state=0)

    client = TrainDashClient(base_url="http://localhost:8000")
    run = client.create_run(name="breast-cancer-gbc", framework="sklearn", task_type="classification")
    print(f"Watch live at: {run.dashboard_url}")

    try:
        clf.fit(X_train, y_train)

        # staged_predict gives us one prediction per added tree — stream those.
        for step, (y_train_pred, y_val_pred, y_val_proba) in enumerate(
            zip(
                clf.staged_predict(X_train),
                clf.staged_predict(X_val),
                clf.staged_predict_proba(X_val),
            ),
            start=1,
        ):
            train_acc = accuracy_score(y_train, y_train_pred)
            val_acc = accuracy_score(y_val, y_val_pred)
            val_ll = log_loss(y_val, y_val_proba, labels=[0, 1])

            cm = _confusion(y_val, y_val_pred, n_classes=2)

            run.log(
                step=step,
                total_steps=N_ESTIMATORS,
                train_accuracy=train_acc,
                val_accuracy=val_acc,
                val_loss=val_ll,
                confusion_matrix=cm,
            )
            if step % 10 == 0 or step == N_ESTIMATORS:
                print(f"trees={step:3d} | val_acc={val_acc:.4f} val_loss={val_ll:.4f}")

        run.complete(summary=f"Final val_acc={val_acc:.4f}")
    except Exception as e:
        run.error(str(e))
        raise


def _confusion(y_true, y_pred, n_classes: int) -> list[list[int]]:
    cm = np.zeros((n_classes, n_classes), dtype=int)
    for t, p in zip(y_true, y_pred):
        cm[int(t), int(p)] += 1
    return cm.tolist()


if __name__ == "__main__":
    main()
