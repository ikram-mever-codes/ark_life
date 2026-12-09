// ═══════════════════════════════════════════════════════════════════════
// Health data adapter — the only place UI components get metric values
// from (spec Task 3: "Decouple data source from UI components").
//
// Today: the mock provider. To connect the H600 wearable, implement
// HealthDataProvider (e.g. reading what the companion app / BLE bridge
// stores on the backend), build each reading with createSnapshot(...,
// { source: "h600_wearable", recorded_at, phase }) and return it from
// getHealthProvider(). No UI component has to change.
// ═══════════════════════════════════════════════════════════════════════
import {
  createSnapshot,
  HealthMarkerKey,
  HealthPhase,
  HealthSeriesPoint,
  HealthSnapshot,
} from "./markers";

export interface HealthDataProvider {
  /** Latest snapshot for a subject, or null when nothing is available. */
  getLatest(subjectId: string): Promise<HealthSnapshot | null>;
  /** One marker over the last `hours` hours, oldest first. */
  getSeries(
    subjectId: string,
    marker: HealthMarkerKey,
    hours: number,
  ): Promise<HealthSeriesPoint[]>;
}

// ─── Mock provider ─────────────────────────────────────────────────────
// Deterministic per subject (stable across reloads), realistic ranges.
// Blood pressure is intentionally null: the H600's sensors (HR, HRV, ECG,
// SpO₂, temperature) do not measure it, so the UI shows "--" for it.

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

/** Small deterministic offset in [-span, +span] for a subject + key. */
const jitter = (seed: number, key: string, span: number) =>
  ((hash(`${seed}:${key}`) % 1000) / 1000) * 2 * span - span;

const MOCK_DELAY_MS = 120;
const delay = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), MOCK_DELAY_MS));

export const mockHealthProvider: HealthDataProvider = {
  async getLatest(subjectId) {
    const seed = hash(subjectId || "arklife");
    const recorded = new Date(Date.now() - (6 + (seed % 9)) * 60_000);
    return delay(
      createSnapshot(
        {
          heart_rate_bpm: Math.round(66 + jitter(seed, "hr", 5)),
          spo2_pct: Math.round(97 + jitter(seed, "spo2", 1.4)),
          respiratory_rate_rpm: Math.round(14 + jitter(seed, "resp", 2)),
          hrv_ms: Math.round(54 + jitter(seed, "hrv", 10)),
          bp_systolic_mmhg: null,
          bp_diastolic_mmhg: null,
          body_temp_c: Math.round((36.6 + jitter(seed, "temp", 0.25)) * 10) / 10,
          sleep_duration_min: Math.round(440 + jitter(seed, "sleep", 45)),
          stress_score: Math.round(32 + jitter(seed, "stress", 12)),
          steps_count: Math.round(6200 + jitter(seed, "steps", 1500)),
          active_calories_kcal: Math.round(320 + jitter(seed, "kcal", 80)),
        },
        { source: "mock", recorded_at: recorded.toISOString(), phase: "rest" },
      ),
    );
  },

  async getSeries(subjectId, marker, hours) {
    const seed = hash(`${subjectId}:${marker}`);
    const now = new Date();
    now.setMinutes(0, 0, 0);
    const points: HealthSeriesPoint[] = [];
    for (let i = hours - 1; i >= 0; i--) {
      const t = new Date(now.getTime() - i * 3_600_000);
      const hour = t.getHours();
      let phase: HealthPhase = "rest";
      let value: number;
      if (marker === "heart_rate_bpm") {
        // Lower during the night, higher in the day, one workout at 18:00.
        const night = hour >= 0 && hour < 7;
        value = night ? 56 : 68;
        value += Math.sin((hour / 24) * Math.PI * 2) * 4;
        if (hour === 18) {
          value = 128;
          phase = "during_exercise";
        } else if (hour === 19) {
          value = 92;
          phase = "recovery";
        }
        value += jitter(seed, `p${i}`, 3);
      } else {
        value = 50 + jitter(seed, `p${i}`, 8);
      }
      points.push({
        value: Math.round(value),
        source: "mock",
        recorded_at: t.toISOString(),
        phase,
      });
    }
    return delay(points);
  },
};

/** The active provider. Swap here when the H600 bridge exists. */
export function getHealthProvider(): HealthDataProvider {
  return mockHealthProvider;
}
