# Health data markers and adapter layer

The avatar Overview dashboard (`/avatars/:id/chat`) shows wearable-style
telemetry: Health overview, Vitals and Daily status. Its metric values are
**never hardcoded in components**. They always come through one adapter layer
that uses the marker names below, so the H600 wearable can be connected later
without changing the UI.

## Markers (fixed names, all `number | null`)

| Key                    | Meaning                     | Unit        |
| ---------------------- | --------------------------- | ----------- |
| `heart_rate_bpm`       | Heart rate                  | bpm         |
| `spo2_pct`             | Blood oxygen saturation     | %           |
| `respiratory_rate_rpm` | Respiratory rate            | breaths/min |
| `hrv_ms`               | Heart rate variability      | ms          |
| `bp_systolic_mmhg`     | Systolic blood pressure     | mmHg        |
| `bp_diastolic_mmhg`    | Diastolic blood pressure    | mmHg        |
| `body_temp_c`          | Body temperature            | °C          |
| `sleep_duration_min`   | Sleep duration              | min         |
| `stress_score`         | Stress / recovery index     | 0–100       |
| `steps_count`          | Daily steps                 | steps       |
| `active_calories_kcal` | Active calories             | kcal        |

Every reading also carries:

- `source`: `"mock" | "manual" | "h600_wearable"`
- `recorded_at`: ISO timestamp string
- `phase`: `"rest" | "during_exercise" | "recovery"`

A missing value is `null` and the UI shows `--` for it. Card heights stay the
same whether values are present or missing.

## Files

| File                                          | Role                                                              |
| --------------------------------------------- | ----------------------------------------------------------------- |
| `frontend/src/lib/health/markers.ts`          | Types, units and labels, `createSnapshot`, `--` formatters, freshness text |
| `frontend/src/lib/health/adapter.ts`          | `HealthDataProvider` interface, mock provider, `getHealthProvider()` |
| `frontend/src/lib/health/useHealthData.ts`    | React hook used by the dashboard                                  |
| `frontend/src/components/twin/TwinPanels.tsx` | Cards that display the snapshot                                   |

## Data origin in the UI

- Each health card shows a badge with the data source: **Mock data**,
  **Manual entry** or **H600 wearable**.
- Each card also shows the phase and how fresh the data is, for example
  "At rest · Updated 8 min ago".
- The Vitals card states that these values are wearable estimates, not
  clinical measurements, and links to **Health › Clinical records**, where the
  certified lab and clinical documents are kept. The two kinds of data are
  never mixed.

## Mock data today

The mock provider returns realistic values that stay the same for a given
avatar. Blood pressure is `null` on purpose, because the H600's sensors (HR,
HRV, ECG, SpO₂ and temperature) do not measure it. The UI therefore shows
`-- mmHg` and the note "Not measured by the device".

## Connecting the H600

1. Have the companion app or BLE bridge store readings on the backend, using
   the marker keys above.
2. Implement `HealthDataProvider` (`getLatest`, `getSeries`) to read them.
   Build each snapshot with
   `createSnapshot(values, { source: "h600_wearable", recorded_at, phase })`.
3. Return the new provider from `getHealthProvider()`.

You don't need to change any UI component. The "Wearable (H600)" row in
Verification & sync switches to "Synced" automatically when the snapshot's
source is `h600_wearable`.
