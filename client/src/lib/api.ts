import type {
  ApiError,
  HealthInfo,
  Job,
  Track,
  TrimResult,
} from "../../../shared/types";

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = `Permintaan gagal (${response.status}).`;
    try {
      const data = (await response.json()) as ApiError;
      if (data?.error) message = data.error;
    } catch {
      // Keep the generic message.
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const api = {
  ensureSession(): Promise<void> {
    return request<{ ok: boolean }>("/api/session").then(() => undefined);
  },

  health(): Promise<HealthInfo> {
    return request<HealthInfo>("/api/health");
  },

  listTracks(): Promise<{ tracks: Track[] }> {
    return request<{ tracks: Track[] }>("/api/tracks");
  },

  getTrack(id: string): Promise<{ track: Track }> {
    return request<{ track: Track }>(`/api/tracks/${id}`);
  },

  createFromYouTube(url: string): Promise<{ job: Job }> {
    return request<{ job: Job }>("/api/tracks/youtube", {
      method: "POST",
      body: JSON.stringify({ url }),
    });
  },

  deleteTrack(id: string): Promise<void> {
    return request<void>(`/api/tracks/${id}`, { method: "DELETE" });
  },

  getJob(id: string): Promise<{ job: Job }> {
    return request<{ job: Job }>(`/api/jobs/${id}`);
  },

  createTrim(
    trackId: string,
    start: number,
    end: number,
  ): Promise<{ job: Job }> {
    return request<{ job: Job }>(`/api/tracks/${trackId}/trims`, {
      method: "POST",
      body: JSON.stringify({ start, end }),
    });
  },

  getTrim(id: string): Promise<{ trim: TrimResult }> {
    return request<{ trim: TrimResult }>(`/api/trims/${id}`);
  },
};

export function uploadAudio(
  file: File,
  onProgress: (percent: number) => void,
): Promise<{ job: Job }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/tracks/upload");

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onerror = () => reject(new Error("Upload gagal. Periksa koneksi Anda."));
    xhr.onabort = () => reject(new Error("Upload dibatalkan."));
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText || "{}");
        if (xhr.status >= 200 && xhr.status < 300) {
          resolve(data as { job: Job });
        } else {
          reject(new Error(data?.error || `Upload gagal (${xhr.status}).`));
        }
      } catch {
        reject(new Error(`Upload gagal (${xhr.status}).`));
      }
    };

    const formData = new FormData();
    formData.append("file", file);
    xhr.send(formData);
  });
}

export function audioUrl(trackId: string): string {
  return `/api/tracks/${trackId}/audio`;
}

export function downloadUrl(trackId: string): string {
  return `/api/tracks/${trackId}/download`;
}
