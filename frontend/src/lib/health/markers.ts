// ═══════════════════════════════════════════════════════════════════════
// Health data markers — the ONE contract shared by mock data, manual entry
// and the H600 wearable (spec: "Same markers from day one").
//
// The field names below are fixed by the ArkLife UI specification. Use them
// unchanged in components, state and payloads: connecting the H600 later
// only means producing a HealthSnapshot with these keys.
// ═══════════════════════════════════════════════════════════════════════

export interface HealthMarkers {
  /** Heart rate (bpm) */
  heart_rate_bpm: number | null;
  /** Blood oxygen saturation (%) */
  spo2_pct: number | null;
  /** Respiratory rate (breaths/min) */
  respiratory_rate_rpm: number | null;
  /** Heart rate variability (ms) */
  hrv_ms: number | null;
  /** Systolic blood pressure (mmHg) */
  bp_systolic_mmhg: number | null;
  /** Diastolic blood pressure (mmHg) */
  bp_diastolic_mmhg: number | null;
  /** Body temperature (°C) */
  body_temp_c: number | null;
  /** Sleep duration (min) */
  sleep_duration_min: number | null;
  /** Stress / recovery index (0–100) */
  stress_score: number | null;
  /** Daily step count */
  steps_count: number | null;
  /** Active / burned calories (kcal) */
  active_calories_kcal: number | null;
}

export type HealthMarkerKey = keyof HealthMarkers;

export const HEALTH_MARKER_KEYS: HealthMarkerKey[] = [
  "heart_rate_bpm",
  "spo2_pct",
  "respiratory_rate_rpm",
  "hrv_ms",
  "bp_systolic_mmhg",
  "bp_diastolic_mmhg",
  "body_temp_c",
  "sleep_duration_min",
  "stress_score",
  "steps_count",
  "active_calories_kcal",
];

/** Where a reading comes from. Never a clinical/lab measurement. */
export type HealthSource = "mock" | "manual" | "h600_wearable";

/** Physiological context of the reading. */
export type HealthPhase = "rest" | "during_exercise" | "recovery";

/** Metadata that always travels with a reading / snapshot. */
export interface HealthMeta {
  source: HealthSource;
  /** ISO timestamp string */
  recorded_at: string;
  phase: HealthPhase;
}

/** A point-in-time set of markers + metadata (one payload). */
export type HealthSnapshot = HealthMarkers & HealthMeta;

/** One value of one marker over time (trend charts). */
export interface HealthSeriesPoint extends HealthMeta {
  value: number | null;
}

/** Display metadata for each marker. */
export const MARKER_INFO: Record<
  HealthMarkerKey,
  { label: string; unit: string; decimals: number }
> = {
  heart_rate_bpm: { label: "Heart rate", unit: "bpm", decimals: 0 },
  spo2_pct: { label: "Blood oxygen (SpO₂)", unit: "%", decimals: 0 },
  respiratory_rate_rpm: { label: "Respiratory rate", unit: "breaths/min", decimals: 0 },
  hrv_ms: { label: "Heart rate variability", unit: "ms", decimals: 0 },
  bp_systolic_mmhg: { label: "Systolic pressure", unit: "mmHg", decimals: 0 },
  bp_diastolic_mmhg: { label: "Diastolic pressure", unit: "mmHg", decimals: 0 },
  body_temp_c: { label: "Body temperature", unit: "°C", decimals: 1 },
  sleep_duration_min: { label: "Sleep", unit: "min", decimals: 0 },
  stress_score: { label: "Stress / recovery index", unit: "/100", decimals: 0 },
  steps_count: { label: "Steps", unit: "steps", decimals: 0 },
  active_calories_kcal: { label: "Active calories", unit: "kcal", decimals: 0 },
};

export const SOURCE_LABEL: Record<HealthSource, string> = {
  mock: "Mock data",
  manual: "Manual entry",
  h600_wearable: "H600 wearable",
};

export const PHASE_LABEL: Record<HealthPhase, string> = {
  rest: "At rest",
  during_exercise: "During exercise",
  recovery: "Recovery",
};

/** Placeholder for any value that is missing or not linked yet. */
export const EMPTY_VALUE = "--";

const isNum = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);

/** Formats a marker value; returns "--" when it is missing. */
export function formatMarker(key: HealthMarkerKey, value: number | null | undefined): string {
  if (!isNum(value)) return EMPTY_VALUE;
  const { decimals } = MARKER_INFO[key];
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/** 442 → "7 h 22 min"; null → "--". */
export function formatSleep(minutes: number | null | undefined): string {
  if (!isNum(minutes)) return EMPTY_VALUE;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h > 0 ? `${h} h ${m} min` : `${m} min`;
}

/**
 * Builds a complete snapshot from partial values: every marker not provided
 * becomes null, so consumers never see an undefined field. Use it for
 * manual entry and for mapping H600 payloads.
 */
export function createSnapshot(
  values: Partial<HealthMarkers>,
  meta: HealthMeta,
): HealthSnapshot {
  const out = { ...meta } as HealthSnapshot;
  for (const k of HEALTH_MARKER_KEYS) {
    const v = values[k];
    out[k] = isNum(v) ? v : null;
  }
  return out;
}

/** "Updated 8 min ago" style freshness text. */
export function freshness(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return EMPTY_VALUE;
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return EMPTY_VALUE;
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return `${d} d ago`;
}
