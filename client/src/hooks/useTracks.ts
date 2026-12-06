import { useCallback, useEffect, useState } from "react";
import type { Track } from "../../../shared/types";
import { api } from "../lib/api";

export function useTracks(pollMs = 5000) {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api.listTracks();
      setTracks(data.tracks);
      setError(null);
    } catch (cause) {
      setError(
        cause instanceof Error ? cause.message : "Gagal memuat daftar track.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const data = await api.listTracks();
        if (!cancelled) {
          setTracks(data.tracks);
          setError(null);
        }
      } catch (cause) {
        if (!cancelled) {
          setError(
            cause instanceof Error ? cause.message : "Gagal memuat daftar track.",
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    const timer = window.setInterval(load, pollMs);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [pollMs]);

  return { tracks, loading, error, refresh };
}
