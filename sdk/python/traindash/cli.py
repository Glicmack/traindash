"""traindash CLI.

    traindash run my_training.py [args...]

Creates a run, prints the dashboard URL, sets TRAINDASH_* env vars, then
exec's the script. Your script just calls `traindash.run_from_env()` to
attach and log metrics — no hardcoded credentials.

Example:
    # my_training.py
    import traindash
    run = traindash.run_from_env()  # returns None if env vars aren't set
    for step in range(1, 51):
        loss = train_one_step()
        if run:
            run.log(step=step, total_steps=50, train_loss=loss)

    $ traindash run my_training.py
    Watch live at: http://localhost:8000/dashboard/run_abc123
    ...your training output...
"""
from __future__ import annotations

import argparse
import os
import sys

from .client import TrainDashClient


def main() -> int:
    parser = argparse.ArgumentParser(prog="traindash", description="TrainDash CLI")
    sub = parser.add_subparsers(dest="cmd")

    run_p = sub.add_parser("run", help="Create a run and exec a Python script that reads TRAINDASH_* env vars.")
    run_p.add_argument("--name", default=None, help="Run name (default: script filename)")
    run_p.add_argument("--framework", default="other", help="pytorch/tensorflow/jax/sklearn/huggingface/other")
    run_p.add_argument("--task-type", default="other", help="classification/regression/generation/rl/other")
    run_p.add_argument("--base-url", default=os.environ.get("TRAINDASH_BASE_URL", "http://localhost:8000"))
    run_p.add_argument("--tag", action="append", default=[], help="Tag (repeatable)")
    run_p.add_argument("script", help="Python script to run")
    run_p.add_argument("script_args", nargs=argparse.REMAINDER, help="Args forwarded to the script")

    args = parser.parse_args()
    if args.cmd != "run":
        parser.print_help()
        return 1

    name = args.name or os.path.splitext(os.path.basename(args.script))[0]
    client = TrainDashClient(base_url=args.base_url)
    try:
        run = client.create_run(
            name=name,
            framework=args.framework,
            task_type=args.task_type,
            tags=args.tag,
        )
    except Exception as e:
        print(f"[traindash] Failed to create run against {args.base_url}: {e}", file=sys.stderr)
        return 2

    print(f"[traindash] run_id: {run.run_id}")
    print(f"[traindash] Watch live at: {run.dashboard_url}")

    env = os.environ.copy()
    env["TRAINDASH_RUN_ID"] = run.run_id
    env["TRAINDASH_API_KEY"] = run.api_key
    env["TRAINDASH_BASE_URL"] = args.base_url

    import subprocess
    cmd = [sys.executable, args.script, *args.script_args]
    proc = subprocess.run(cmd, env=env)
    return proc.returncode


if __name__ == "__main__":
    sys.exit(main())
