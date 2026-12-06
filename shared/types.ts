export type TrackSource = "youtube" | "upload";

export interface Track {
  id: string;
  title: string;
  artist: string | null;
  duration: number;
  thumbnail: string | null;
  sourceUrl: string | null;
  source: TrackSource;
  bitrate: number | null;
  sizeBytes: number;
  peaks: number[];
  createdAt: number;
  expiresAt: number;
}

export type JobStatus = "queued" | "downloading" | "processing" | "ready" | "error";

export type JobKind = "ingest" | "trim";

export interface Job {
  id: string;
  kind: JobKind;
  status: JobStatus;
  progress: number;
  message: string;
  error?: string;
  createdAt: number;
  updatedAt: number;
  trackId?: string;
  trim?: TrimResult;
}

export interface TrimResult {
  id: string;
  trackId: string;
  start: number;
  end: number;
  duration: number;
  fileName: string;
  sizeBytes: number;
  downloadUrl: string;
  expiresAt: number;
}

export interface HealthInfo {
  ok: boolean;
  ffmpeg: { available: boolean; version: string | null };
  ffprobe: { available: boolean; version: string | null };
  ytdlp: { available: boolean; version: string | null };
  uptime: number;
}

export interface ApiError {
  error: string;
}

export interface CreateTrackResponse {
  job: Job;
}

export interface TrimRequest {
  start: number;
  end: number;
}
