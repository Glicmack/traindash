"""PPO on CartPole-v1 — stream reward + episode length via a callback.

Uses stable-baselines3 + gymnasium (both CPU-friendly).

Requirements:
    pip install stable-baselines3 gymnasium
Run:
    python examples/rl_cartpole.py
"""
import numpy as np
from stable_baselines3 import PPO
from stable_baselines3.common.callbacks import BaseCallback

from traindash import TrainDashClient


class TrainDashSB3Callback(BaseCallback):
    """SB3 callback that streams per-rollout metrics."""

    def __init__(self, run, total_timesteps: int, log_every: int = 2048):
        super().__init__(verbose=0)
        self.run = run
        self.total_timesteps = total_timesteps
        self.log_every = log_every
        self.last_logged = 0
        self.step = 0

    def _on_step(self) -> bool:
        # Called every env step. We aggregate per rollout.
        if self.num_timesteps - self.last_logged >= self.log_every:
            self.last_logged = self.num_timesteps
            self.step += 1
            info_buffer = getattr(self.model, "ep_info_buffer", None)
            rewards = [ep["r"] for ep in info_buffer] if info_buffer else []
            lens = [ep["l"] for ep in info_buffer] if info_buffer else []
            logger_vals = self.model.logger.name_to_value if hasattr(self.model, "logger") else {}
            payload = {
                "step": self.step,
                "total_steps": max(1, self.total_timesteps // self.log_every),
                "custom_metrics": {
                    "mean_episode_reward": float(np.mean(rewards)) if rewards else 0.0,
                    "mean_episode_length": float(np.mean(lens)) if lens else 0.0,
                    "timesteps": float(self.num_timesteps),
                },
            }
            # Pull policy loss + value loss if SB3 exposed them.
            for k in ("train/policy_gradient_loss", "train/value_loss", "train/entropy_loss"):
                if k in logger_vals:
                    payload["custom_metrics"][k.split("/")[-1]] = float(logger_vals[k])
            self.run._post(f"/api/external/{self.run.run_id}/metric", payload)
        return True


def main(total_timesteps: int = 20_000):
    import gymnasium as gym  # local import so the file still imports if gym is missing
    env = gym.make("CartPole-v1")

    client = TrainDashClient()
    run = client.create_run(name="ppo-cartpole", framework="other", task_type="rl", tags=["sb3", "ppo"])
    print(f"Watch live at: {run.dashboard_url}")

    try:
        model = PPO("MlpPolicy", env, verbose=0, device="cpu", n_steps=2048)
        model.learn(total_timesteps=total_timesteps, callback=TrainDashSB3Callback(run, total_timesteps))
        run.complete(summary=f"Trained PPO for {total_timesteps} timesteps")
    except Exception as e:
        run.error(str(e))
        raise


if __name__ == "__main__":
    main()
