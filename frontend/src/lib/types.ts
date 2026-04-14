export type Framework = "pytorch" | "tensorflow" | "jax" | "sklearn" | "huggingface" | "other";
export type TaskType = "classification" | "regression" | "generation" | "rl" | "other";
export type RunSource = "builtin" | "external";
export type RunStatus = "waiting" | "running" | "complete" | "error";

export interface ColumnStat {
  dtype: "numeric" | "categorical";
  nulls: number;
  unique: number;
  min?: number | null;
  max?: number | null;
  mean?: number | null;
}

export interface DatasetSummary {
  dataset_id: string;
  filename: string;
  columns: string[];
  rows: number;
  preview: Record<string, string>[];
  stats: Record<string, ColumnStat>;
}

export type ModelType = "mlp" | "tabular_cnn" | "logistic_regression";

export interface Hyperparams {
  learning_rate: number;
  epochs: number;
  batch_size: number;
  hidden_sizes: number[];
  dropout: number;
  n_filters: number;
  kernel_size: number;
}

export interface TrainRequest {
  dataset_id: string;
  target_column: string;
  model_type: ModelType;
  task_type?: TaskType;
  hyperparams: Hyperparams;
}

/** Universal metric point — same for built-in + external. Optional fields = absent panel. */
export interface MetricPoint {
  step: number;
  total_steps?: number;
  train_loss?: number;
  val_loss?: number;
  train_accuracy?: number;
  val_accuracy?: number;
  learning_rate?: number;
  confusion_matrix?: number[][];
  feature_importance?: Record<string, number>;
  predictions_vs_actual?: { predicted: number[]; actual: number[] };
  custom_metrics?: Record<string, number>;
  timestamp?: number;
}

export interface RunMetaMessage {
  type: "run_meta";
  run_id: string;
  name: string;
  source: RunSource;
  framework?: Framework;
  task_type?: TaskType;
  status: RunStatus;
  feature_names: string[];
  class_names: string[];
  created_at: number;
  media_tags?: string[];
}

export interface TrainingStartedMessage {
  type: "training_started";
  feature_names: string[];
  class_names: string[];
  task_type: TaskType;
  n_train: number;
  n_val: number;
}

export interface TrainingCompleteMessage {
  type: "training_complete";
  training_time_seconds?: number;
  final_metrics?: Record<string, unknown>;
  summary?: string;
}

export interface ErrorMessage {
  type: "error";
  message: string;
}

export interface MediaItem {
  step: number;
  tag: string;
  media_type: "image" | "video";
  filename: string;
  url: string;
  caption?: string | null;
  created_at: number;
}

export interface MediaUpdateMessage {
  type: "media_update";
  step: number;
  tag: string;
  media_type: "image" | "video";
  count: number;
}

export interface GpuStats {
  index: number;
  name?: string | null;
  util: number;
  mem_used_mb: number;
  mem_total_mb: number;
  temp_c?: number | null;
  power_w?: number | null;
}

export interface SystemMetricsMessage {
  type: "system_metrics";
  timestamp: number;
  cpu_util: number;
  ram_used_mb: number;
  ram_total_mb: number;
  disk_read_mb_s?: number;
  disk_write_mb_s?: number;
  net_sent_mb_s?: number;
  net_recv_mb_s?: number;
  gpus?: GpuStats[];
  process?: { cpu_util: number; mem_mb: number };
}

export type WSMessage =
  | RunMetaMessage
  | TrainingStartedMessage
  | TrainingCompleteMessage
  | ErrorMessage
  | MediaUpdateMessage
  | SystemMetricsMessage
  | (MetricPoint & { type?: undefined });

export interface CreateExternalRunRequest {
  name: string;
  description?: string;
  framework: Framework;
  task_type: TaskType;
  tags?: string[];
}

export interface CreateExternalRunResponse {
  run_id: string;
  api_key: string;
  dashboard_url: string;
  websocket_url: string;
}

export interface RunSummary {
  run_id: string;
  name: string;
  source: RunSource;
  framework?: Framework;
  task_type?: TaskType;
  model_type?: string;
  status: RunStatus;
  created_at: number;
  completed_at?: number;
  epochs: number;
  final_train_loss?: number | null;
  final_val_loss?: number | null;
  final_val_accuracy?: number | null;
  final_r2?: number | null;
  has_model: boolean;
  tags: string[];
  dataset_filename?: string;
  training_time_seconds?: number | null;
}

export interface RunDetail extends RunSummary {
  config: Record<string, unknown>;
  feature_names: string[];
  class_names: string[];
  history: MetricPoint[];
  final_metrics: Record<string, unknown>;
}
