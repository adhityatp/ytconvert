import { useEffect, useRef, useState } from "react";
import type { Job } from "../../../shared/types";
import { api } from "../lib/api";

export function useJob(
  jobId: string | null,
  onSettled?: (job: Job) => void,
): { job: Job | null; error: string | null } {
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState<string | null>(null);
  const callbackRef = useRef(onSettled);
  callbackRef.current = onSettled;

  useEffect(() => {
    setJob(null);
    setError(null);

    if (!jobId) return;

    let cancelled = false;
    let timer: number | undefined;
    let reported = false;

    const tick = async () => {
      try {
        const data = await api.getJob(jobId);
        if (cancelled) return;
        setJob(data.job);

        const settled =
          data.job.status === "ready" || data.job.status === "error";
        if (settled && !reported) {
          reported = true;
          callbackRef.current?.(data.job);
          return;
        }
        if (!settled) {
          timer = window.setTimeout(tick, 650);
        }
      } catch (cause) {
        if (cancelled) return;
        setError(
          cause instanceof Error ? cause.message : "Gagal memeriksa status job.",
        );
      }
    };

    void tick();

    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [jobId]);

  return { job, error };
}
