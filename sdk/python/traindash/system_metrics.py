"""Client-side system metrics collector — runs in the user's training process.

Polls psutil + pynvml on the training host (which is often different from the
dashboard host) and POSTs to the dashboard's /api/external/{run_id}/system endpoint.

Usage:
    from traindash import TrainDashClient
    client = TrainDashClient("http://localhost:8000")
    run = client.create_run(name="my-vae", framework="pytorch", task_type="generation")
    run.enable_system_metrics(interval=5)   # background daemon thread
"""
from __future__ import annotations

import os
import threading
import time
from typing import Any, Optional

try:
    import psutil
    _HAS_PSUTIL = True
except ImportError:
    _HAS_PSUTIL = False

try:
    import pynvml
    pynvml.nvmlInit()
    _HAS_NVML = True
except Exception:
    _HAS_NVML = False


def _gpu_stats() -> list[dict[str, Any]]:
    if not _HAS_NVML:
        return []
    try:
        n = pynvml.nvmlDeviceGetCount()
    except Exception:
        return []
    out = []
    for i in range(n):
        try:
            h = pynvml.nvmlDeviceGetHandleByIndex(i)
            util = pynvml.nvmlDeviceGetUtilizationRates(h)
            mem = pynvml.nvmlDeviceGetMemoryInfo(h)
            try:
                temp = pynvml.nvmlDeviceGetTemperature(h, pynvml.NVML_TEMPERATURE_GPU)
            except Exception:
                temp = None
            try:
                power = pynvml.nvmlDeviceGetPowerUsage(h) / 1000.0
            except Exception:
                power = None
            try:
                name = pynvml.nvmlDeviceGetName(h)
                if isinstance(name, bytes):
                    name = name.decode("utf-8", errors="ignore")
            except Exception:
                name = None
            out.append({
                "index": i, "name": name,
                "util": float(util.gpu),
                "mem_used_mb": mem.used / (1024 * 1024),
                "mem_total_mb": mem.total / (1024 * 1024),
                "temp_c": float(temp) if temp is not None else None,
                "power_w": float(power) if power is not None else None,
            })
        except Exception:
            continue
    return out


class ClientSystemCollector(threading.Thread):
    """Daemon thread that POSTs system metrics every `interval` seconds."""

    def __init__(self, run, interval: float = 5.0):
        super().__init__(daemon=True, name="traindash-system-metrics")
        self._run_handle = run  # NOT self.run — that would shadow Thread.run()
        self.interval = interval
        self._stop = threading.Event()
        self._proc = psutil.Process(os.getpid()) if _HAS_PSUTIL else None
        self._last_disk = psutil.disk_io_counters() if _HAS_PSUTIL else None
        self._last_net = psutil.net_io_counters() if _HAS_PSUTIL else None
        self._last_t = time.time()
        if _HAS_PSUTIL:
            psutil.cpu_percent(interval=None)
            self._proc.cpu_percent(interval=None)

    def stop(self) -> None:
        self._stop.set()

    def run(self) -> None:
        if not _HAS_PSUTIL:
            return
        while not self._stop.wait(self.interval):
            try:
                msg = self._sample()
                self._post(msg)
            except Exception:
                pass

    def _sample(self) -> dict[str, Any]:
        now = time.time()
        dt = max(now - self._last_t, 1e-3)
        disk = psutil.disk_io_counters()
        net = psutil.net_io_counters()
        disk_read = max(0.0, (disk.read_bytes - self._last_disk.read_bytes) / dt / (1024 * 1024)) if disk and self._last_disk else 0.0
        disk_write = max(0.0, (disk.write_bytes - self._last_disk.write_bytes) / dt / (1024 * 1024)) if disk and self._last_disk else 0.0
        net_sent = max(0.0, (net.bytes_sent - self._last_net.bytes_sent) / dt / (1024 * 1024)) if net and self._last_net else 0.0
        net_recv = max(0.0, (net.bytes_recv - self._last_net.bytes_recv) / dt / (1024 * 1024)) if net and self._last_net else 0.0
        self._last_disk = disk
        self._last_net = net
        self._last_t = now
        vmem = psutil.virtual_memory()
        return {
            "timestamp": now,
            "cpu_util": float(psutil.cpu_percent(interval=None)),
            "ram_used_mb": vmem.used / (1024 * 1024),
            "ram_total_mb": vmem.total / (1024 * 1024),
            "disk_read_mb_s": float(disk_read),
            "disk_write_mb_s": float(disk_write),
            "net_sent_mb_s": float(net_sent),
            "net_recv_mb_s": float(net_recv),
            "gpus": _gpu_stats(),
            "process": {
                "cpu_util": float(self._proc.cpu_percent(interval=None)),
                "mem_mb": self._proc.memory_info().rss / (1024 * 1024),
            },
        }

    def _post(self, msg: dict[str, Any]) -> None:
        import requests
        try:
            requests.post(
                f"{self._run_handle.base_url}/api/external/{self._run_handle.run_id}/system",
                json=msg,
                headers={"Authorization": f"Bearer {self._run_handle.api_key}"},
                timeout=3,
            )
        except requests.RequestException:
            pass
