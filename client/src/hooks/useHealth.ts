import { useEffect, useState } from "react";
import type { HealthInfo } from "../../../shared/types";
import { api } from "../lib/api";

export function useHealth() {
  const [health, setHealth] = useState<HealthInfo | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .health()
      .then((data) => {
        if (!cancelled) setHealth(data);
      })
      .catch(() => {
        if (!cancelled) setHealth(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return health;
}
