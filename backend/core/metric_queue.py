from __future__ import annotations

import asyncio
import time
from collections import defaultdict
from typing import Any, Optional

HISTORY_CAP = 10_000


class MetricBroker:
    """Per-run metric fan-out with replay history.

    publish(run_id, msg) → appends to history + pushes to all live subscribers.
    subscribe(run_id) → returns (queue, history_snapshot). Caller should drain
        the snapshot first, then loop on queue.get().
    """

    def __init__(self):
        self._history: dict[str, list[dict[str, Any]]] = defaultdict(list)
        self._subscribers: dict[str, list[asyncio.Queue]] = defaultdict(list)
        self._lock = asyncio.Lock()

    async def publish(self, run_id: str, msg: dict[str, Any], ephemeral: bool = False) -> None:
        """Publish a message. If ephemeral=True, skip history (not replayed to late joiners).

        Used by high-frequency channels like system_metrics where replaying 1000s of
        5-second samples to a fresh client would bloat the stream.
        """
        if "timestamp" not in msg or msg.get("timestamp") is None:
            msg = {**msg, "timestamp": time.time()}
        async with self._lock:
            if not ephemeral:
                history = self._history[run_id]
                history.append(msg)
                if len(history) > HISTORY_CAP:
                    del history[: len(history) - HISTORY_CAP]
            queues = list(self._subscribers[run_id])
        for q in queues:
            try:
                q.put_nowait(msg)
            except asyncio.QueueFull:
                # subscriber too slow — drop
                pass

    async def subscribe(self, run_id: str) -> tuple[asyncio.Queue, list[dict[str, Any]]]:
        q: asyncio.Queue = asyncio.Queue(maxsize=1024)
        async with self._lock:
            snapshot = list(self._history[run_id])
            self._subscribers[run_id].append(q)
        return q, snapshot

    async def unsubscribe(self, run_id: str, queue: asyncio.Queue) -> None:
        async with self._lock:
            subs = self._subscribers.get(run_id)
            if subs and queue in subs:
                subs.remove(queue)

    def history(self, run_id: str) -> list[dict[str, Any]]:
        return list(self._history.get(run_id, []))

    def has_run(self, run_id: str) -> bool:
        return run_id in self._history or run_id in self._subscribers

    def hydrate(self, run_id: str, history: list[dict[str, Any]]) -> None:
        """Load persisted history into memory (used on server restart)."""
        if history:
            self._history[run_id] = list(history[-HISTORY_CAP:])

    def drop(self, run_id: str) -> None:
        self._history.pop(run_id, None)
        self._subscribers.pop(run_id, None)


broker = MetricBroker()
