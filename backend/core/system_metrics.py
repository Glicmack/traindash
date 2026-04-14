"""System metrics collector — CPU/RAM/Disk/Net/GPU.

Runs as an asyncio task per active run. Polls every N seconds via psutil + pynvml
and publishes ephemeral `system_metrics` messages to the broker.
"""
from __future__ import annotations

import asyncio
import os
import time
from typing import Any, Optional

import psutil

# pynvml is optional — many machines (and Macs) don't have it.
try:
    import pynvml
    _HAS_NVML = True
    try:
        pynvml.nvmlInit()
    except Exception:
        _HAS_NVML = False
except ImportError:
    _HAS_NVML = False


def _gpu_stats() -> list[dict[str, Any]]:
    if not _HAS_NVML:
        return []
    try:
        n = pynvml.nvmlDeviceGetCount()
    except Exception:
        return []
    out: list[dict[str, Any]] = []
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
                power = pynvml.nvmlDeviceGetPowerUsage(h) / 1000.0  # mW → W
            except Exception:
                power = None
            try:
                name = pynvml.nvmlDeviceGetName(h)
                if isinstance(name, bytes):
                    name = name.decode("utf-8", errors="ignore")
            except Exception:
                name = None
            out.append({
                "index": i,
                "name": name,
                "util": float(util.gpu),
                "mem_used_mb": mem.used / (1024 * 1024),
                "mem_total_mb": mem.total / (1024 * 1024),
                "temp_c": float(temp) if temp is not None else None,
                "power_w": float(power) if power is not None else None,
            })
        except Exception:
            continue
    return out


class SystemMetricsCollector:
    def __init__(self, broker, run_id: str, interval: float = 5.0):
        self.broker = broker
        self.run_id = run_id
        self.interval = interval
        self._task: Optional[asyncio.Task] = None
        self._stopped = False
        self._proc = psutil.Process(os.getpid())

        # Prime cumulative counters for delta-based rates.
        self._last_disk = psutil.disk_io_counters()
        self._last_net = psutil.net_io_counters()
        self._last_t = time.time()
        # Prime CPU% baseline (first call returns 0.0 anyway).
        psutil.cpu_percent(interval=None)
        self._proc.cpu_percent(interval=None)

    def start(self) -> None:
        if self._task is not None:
            return
        self._task = asyncio.create_task(self._run())

    async def stop(self) -> None:
        self._stopped = True
        if self._task:
            self._task.cancel()
            try:
                await self._task
            except (asyncio.CancelledError, Exception):
                pass
            self._task = None

    async def _run(self) -> None:
        try:
            while not self._stopped:
                await asyncio.sleep(self.interval)
                if self._stopped:
                    break
                msg = self._sample()
                await self.broker.publish(self.run_id, msg, ephemeral=True)
        except asyncio.CancelledError:
            return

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
            "type": "system_metrics",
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
