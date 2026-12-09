"use client";
import { useEffect, useState } from "react";
import { getHealthProvider } from "./adapter";
import type { HealthSeriesPoint, HealthSnapshot } from "./markers";

export interface HealthDataState {
  snapshot: HealthSnapshot | null;
  heartRateSeries: HealthSeriesPoint[];
  loading: boolean;
  error: string | null;
}

/** Health data for the dashboard, always via the adapter layer. */
export function useHealthData(subjectId: string | undefined): HealthDataState {
  const [state, setState] = useState<HealthDataState>({
    snapshot: null,
    heartRateSeries: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (!subjectId) return;
    let cancelled = false;
    const provider = getHealthProvider();
    Promise.all([
      provider.getLatest(subjectId),
      provider.getSeries(subjectId, "heart_rate_bpm", 24),
    ])
      .then(([snapshot, heartRateSeries]) => {
        if (!cancelled) setState({ snapshot, heartRateSeries, loading: false, error: null });
      })
      .catch((e) => {
        if (!cancelled)
          setState({
            snapshot: null,
            heartRateSeries: [],
            loading: false,
            error: e?.message || "Health data unavailable",
          });
      });
    return () => {
      cancelled = true;
    };
  }, [subjectId]);

  return state;
}
