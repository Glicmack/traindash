import type {
  CreateExternalRunRequest,
  CreateExternalRunResponse,
  DatasetSummary,
  MediaItem,
  RunDetail,
  RunSummary,
  TrainRequest,
} from "./types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export function wsUrl(path: string): string {
  const httpBase = API_URL.replace(/\/$/, "");
  return httpBase.replace(/^http/, "ws") + path;
}

async function handle<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let detail = res.statusText;
    try {
      const j = await res.json();
      detail = j.detail || detail;
    } catch {
      // ignore
    }
    throw new Error(detail);
  }
  return res.json();
}

export async function uploadCSV(file: File): Promise<DatasetSummary> {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch(`${API_URL}/api/upload`, { method: "POST", body: fd });
  return handle<DatasetSummary>(res);
}

export async function listSampleDatasets(): Promise<{ datasets: { name: string; filename: string }[] }> {
  const res = await fetch(`${API_URL}/api/sample_datasets`);
  return handle(res);
}

export async function loadSampleDataset(name: string): Promise<DatasetSummary> {
  const res = await fetch(`${API_URL}/api/sample_datasets/${encodeURIComponent(name)}/load`, {
    method: "POST",
  });
  return handle<DatasetSummary>(res);
}

export async function startTraining(req: TrainRequest): Promise<{ run_id: string }> {
  const res = await fetch(`${API_URL}/api/train`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  return handle(res);
}

export async function createExternalRun(req: CreateExternalRunRequest): Promise<CreateExternalRunResponse> {
  const res = await fetch(`${API_URL}/api/external/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(req),
  });
  return handle(res);
}

export async function listRuns(): Promise<{ runs: RunSummary[] }> {
  const res = await fetch(`${API_URL}/api/runs`);
  return handle(res);
}

export async function getRun(runId: string): Promise<RunDetail> {
  const res = await fetch(`${API_URL}/api/runs/${runId}`);
  return handle<RunDetail>(res);
}

export async function deleteRun(runId: string): Promise<{ deleted: string }> {
  const res = await fetch(`${API_URL}/api/runs/${runId}`, { method: "DELETE" });
  return handle(res);
}

export function modelDownloadUrl(runId: string): string {
  return `${API_URL}/api/runs/${runId}/model`;
}

export async function listMedia(runId: string, opts?: { tag?: string; step?: number }): Promise<{ items: MediaItem[] }> {
  const params = new URLSearchParams();
  if (opts?.tag) params.set("tag", opts.tag);
  if (opts?.step != null) params.set("step", String(opts.step));
  const qs = params.toString() ? `?${params.toString()}` : "";
  const res = await fetch(`${API_URL}/api/runs/${runId}/media${qs}`);
  return handle(res);
}

export function mediaFileUrl(relativeUrl: string): string {
  return `${API_URL}${relativeUrl}`;
}
