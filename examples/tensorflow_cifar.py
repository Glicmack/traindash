"""TensorFlow/Keras CIFAR-10 — stream via a Keras Callback.

Requirements:
    pip install -e ./sdk/python
    pip install tensorflow

Run (with the TrainDash backend up):
    python examples/tensorflow_cifar.py
"""
import tensorflow as tf
from tensorflow import keras

from traindash import TrainDashClient


class TrainDashCallback(keras.callbacks.Callback):
    def __init__(self, run):
        super().__init__()
        self.run = run

    def on_epoch_end(self, epoch, logs=None):
        logs = logs or {}
        self.run.log(
            step=epoch + 1,
            total_steps=self.params.get("epochs"),
            train_loss=float(logs.get("loss", 0.0)),
            val_loss=float(logs.get("val_loss", 0.0)) if "val_loss" in logs else None,
            train_accuracy=float(logs.get("accuracy", 0.0)) if "accuracy" in logs else None,
            val_accuracy=float(logs.get("val_accuracy", 0.0)) if "val_accuracy" in logs else None,
        )


def build_model():
    return keras.Sequential([
        keras.layers.Conv2D(32, 3, activation="relu", padding="same", input_shape=(32, 32, 3)),
        keras.layers.MaxPool2D(),
        keras.layers.Conv2D(64, 3, activation="relu", padding="same"),
        keras.layers.MaxPool2D(),
        keras.layers.Flatten(),
        keras.layers.Dense(64, activation="relu"),
        keras.layers.Dense(10),
    ])


def main(epochs: int = 3):
    (x_train, y_train), (x_val, y_val) = keras.datasets.cifar10.load_data()
    x_train = x_train.astype("float32") / 255.0
    x_val = x_val.astype("float32") / 255.0

    model = build_model()
    model.compile(
        optimizer="adam",
        loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True),
        metrics=["accuracy"],
    )

    client = TrainDashClient(base_url="http://localhost:8000")
    run = client.create_run(name="cifar10-keras", framework="tensorflow", task_type="classification")
    print(f"Watch live at: {run.dashboard_url}")

    try:
        model.fit(
            x_train, y_train,
            validation_data=(x_val, y_val),
            epochs=epochs,
            batch_size=128,
            callbacks=[TrainDashCallback(run)],
            verbose=2,
        )
        run.complete(summary=f"Trained for {epochs} epochs")
    except Exception as e:
        run.error(str(e))
        raise


if __name__ == "__main__":
    main()
