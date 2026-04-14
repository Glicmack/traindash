"use client";

import { useEffect, useRef, useState } from "react";

export type WSStatus = "connecting" | "open" | "closed" | "error";

interface UseWSOptions<T> {
  url: string;
  onMessage: (msg: T) => void;
  enabled?: boolean;
  maxAttempts?: number;
}

export function useWebSocket<T>({ url, onMessage, enabled = true, maxAttempts = 5 }: UseWSOptions<T>) {
  const [status, setStatus] = useState<WSStatus>("connecting");
  const wsRef = useRef<WebSocket | null>(null);
  const attemptsRef = useRef(0);
  const onMessageRef = useRef(onMessage);
  const closedByUsRef = useRef(false);

  useEffect(() => {
    onMessageRef.current = onMessage;
  }, [onMessage]);

  useEffect(() => {
    if (!enabled || !url) return;
    closedByUsRef.current = false;

    const connect = () => {
      setStatus("connecting");
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        attemptsRef.current = 0;
        setStatus("open");
      };

      ws.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data) as T;
          onMessageRef.current(data);
        } catch {
          /* ignore non-json frames */
        }
      };

      ws.onerror = () => {
        setStatus("error");
      };

      ws.onclose = () => {
        setStatus("closed");
        if (closedByUsRef.current) return;
        if (attemptsRef.current >= maxAttempts) return;
        const backoff = Math.min(1000 * 2 ** attemptsRef.current, 8000);
        attemptsRef.current += 1;
        setTimeout(connect, backoff);
      };
    };

    connect();

    return () => {
      closedByUsRef.current = true;
      wsRef.current?.close();
    };
  }, [url, enabled, maxAttempts]);

  return { status };
}
