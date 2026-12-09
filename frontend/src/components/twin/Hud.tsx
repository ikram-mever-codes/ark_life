// ═══════════════════════════════════════════════════════════════════════
// Dashboard building blocks (ArkLife UI specification, Nov 2026):
// dark cards (#0D1116) with subtle borders, one teal accent, readable type
// (≥12px mobile, ≥11px desktop), explicit units, "--" for missing values.
// ═══════════════════════════════════════════════════════════════════════
import React from "react";
import {
  EMPTY_VALUE,
  freshness,
  HealthMeta,
  HealthSeriesPoint,
  PHASE_LABEL,
  SOURCE_LABEL,
} from "@/lib/health/markers";

const ACCENT = (a: number) => `rgb(var(--accent-rgb) / ${a})`;

/** Card with a title row. */
export function HudPanel({
  title,
  badge,
  action,
  children,
  footer,
  className = "",
}: {
  title: string;
  badge?: React.ReactNode;
  action?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`twin-card p-4 lg:p-5 ${className}`}>
      <header className="flex items-center justify-between gap-2 mb-4 min-h-6">
        <h2 className="hud-title text-[13px] lg:text-[13px] text-foreground tracking-[0.12em]">
          {title}
        </h2>
        <div className="flex items-center gap-2 shrink-0">
          {badge}
          {action}
        </div>
      </header>
      {children}
      {footer && (
        <footer className="mt-4 pt-3 border-t border-divider text-meta text-foreground-subtle leading-relaxed">
          {footer}
        </footer>
      )}
    </section>
  );
}

/** Value with unit; renders "--" (and no unit) when the value is missing. */
export function Value({
  value,
  unit,
  className = "",
  unitClassName = "",
}: {
  value: React.ReactNode;
  unit?: string;
  className?: string;
  unitClassName?: string;
}) {
  const empty =
    value === undefined || value === null || value === "" || value === EMPTY_VALUE;
  return (
    <span className={`${empty ? "text-foreground-subtle" : "text-foreground"} ${className}`}>
      {empty ? EMPTY_VALUE : value}
      {unit && (
        <span className={`text-meta text-foreground-muted font-normal ml-1 ${unitClassName}`}>
          {unit}
        </span>
      )}
    </span>
  );
}

/** Label / value pair (Identity card). */
export function HudField({ label, value }: { label: string; value?: React.ReactNode }) {
  const empty = value === undefined || value === null || value === "";
  return (
    <div className="min-w-0">
      <p className="hud-label">{label}</p>
      <p
        className={`text-sm mt-1 truncate ${empty ? "text-foreground-subtle" : "text-foreground"}`}
        title={typeof value === "string" ? value : undefined}
      >
        {empty ? EMPTY_VALUE : value}
      </p>
    </div>
  );
}

/** Origin of the data: mock / manual / H600 wearable. */
export function SourceBadge({ source }: { source: HealthMeta["source"] | null }) {
  if (!source)
    return (
      <span className="text-meta font-semibold uppercase tracking-wider text-foreground-subtle border border-border px-1.5 py-0.5 rounded">
        No data
      </span>
    );
  const cls =
    source === "mock"
      ? "text-warning border-warning/35 bg-warning/10"
      : source === "manual"
        ? "text-info border-info/35 bg-info/10"
        : "text-primary border-primary/35 bg-primary/10";
  return (
    <span
      className={`text-meta font-semibold uppercase tracking-wider border px-1.5 py-0.5 rounded whitespace-nowrap ${cls}`}
      title={
        source === "mock"
          ? "Sample values — replaced by live data once the H600 wearable is connected"
          : undefined
      }
    >
      {SOURCE_LABEL[source]}
    </span>
  );
}

/** "At rest · Updated 8 min ago" */
export function MetaLine({ meta }: { meta: HealthMeta | null }) {
  return (
    <span>
      {meta ? (
        <>
          {PHASE_LABEL[meta.phase]} · Updated {freshness(meta.recorded_at)}
        </>
      ) : (
        "Not connected"
      )}
    </span>
  );
}

/** Circular score gauge. Shows "--" when the value is missing. */
export function ScoreRing({
  value,
  max = 100,
  size = 112,
  caption,
}: {
  value: number | null;
  max?: number;
  size?: number;
  caption?: string;
}) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const has = typeof value === "number" && Number.isFinite(value);
  const pct = has ? Math.max(0, Math.min(1, value / max)) : 0;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--divider)" strokeWidth={stroke} />
        {has && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--arklife-primary)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={c * (1 - pct)}
            style={{ filter: `drop-shadow(0 0 5px ${ACCENT(0.4)})` }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span
          className={`hud-metric text-[32px] leading-none ${has ? "text-foreground" : "text-foreground-subtle"}`}
        >
          {has ? value : EMPTY_VALUE}
        </span>
        <span className="text-meta text-foreground-muted mt-1">
          {caption ?? `/ ${max}`}
        </span>
      </div>
    </div>
  );
}

/** Icon + label + value with unit (Health overview). */
export function StatLine({
  icon,
  label,
  value,
  unit,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  unit?: string;
}) {
  return (
    <div className="flex items-center gap-3 min-w-0">
      <span className="h-8 w-8 rounded-md bg-primary/10 text-primary flex items-center justify-center shrink-0">
        {icon}
      </span>
      <div className="min-w-0">
        <p className="hud-label truncate">{label}</p>
        <p className="hud-metric text-lg leading-tight mt-0.5">
          <Value value={value} unit={unit} />
        </p>
      </div>
    </div>
  );
}

/** Row: label left, value + unit right (Vitals readouts). */
export function MetricRow({
  label,
  value,
  unit,
  hint,
}: {
  label: string;
  value: React.ReactNode;
  unit?: string;
  hint?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2.5 border-t border-divider first:border-t-0">
      <div className="min-w-0">
        <p className="text-sm text-foreground-muted truncate">{label}</p>
        {hint && <p className="text-meta text-foreground-subtle">{hint}</p>}
      </div>
      <span className="hud-metric text-base whitespace-nowrap">
        <Value value={value} unit={unit} />
      </span>
    </div>
  );
}

/** Thin status bar: label left, status text right (Daily status). */
export function LevelBar({
  label,
  pct,
  status,
}: {
  label: string;
  /** 0..100, or null when there is no value */
  pct: number | null;
  status: string;
}) {
  const has = typeof pct === "number" && Number.isFinite(pct);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 mb-2">
        <span className="text-sm text-foreground-muted">{label}</span>
        <span className={`text-meta whitespace-nowrap ${has ? "text-foreground" : "text-foreground-subtle"}`}>
          {status}
        </span>
      </div>
      <div className="h-1 rounded-full bg-divider overflow-hidden" aria-hidden>
        {has && (
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Line trend chart (24 h), dark-mode, with min/max guides and time labels.
 * Points with a null value break the line instead of being invented.
 */
export function TrendChart({
  points,
  unit,
  height = 96,
}: {
  points: HealthSeriesPoint[];
  unit: string;
  height?: number;
}) {
  const vals = points.map((p) => p.value).filter((v): v is number => typeof v === "number");
  if (vals.length < 2) {
    return (
      <div
        className="flex items-center justify-center rounded-md border border-dashed border-border text-meta text-foreground-subtle"
        style={{ height }}
      >
        No trend data yet
      </div>
    );
  }
  const W = 300;
  const padT = 8;
  const padB = 8;
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const span = max - min || 1;
  const x = (i: number) => (i / (points.length - 1)) * W;
  const y = (v: number) => padT + (1 - (v - min) / span) * (height - padT - padB);

  let d = "";
  points.forEach((p, i) => {
    if (typeof p.value !== "number") return;
    const prev = points[i - 1];
    const cmd = i > 0 && typeof prev?.value === "number" ? "L" : "M";
    d += `${cmd}${x(i).toFixed(1)},${y(p.value).toFixed(1)} `;
  });
  const area = `${d} L${W},${height} L0,${height} Z`;
  const fmtTime = (iso: string) =>
    new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const mid = Math.floor(points.length / 2);

  return (
    <figure>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${height}`}
          className="w-full block"
          style={{ height }}
          preserveAspectRatio="none"
          role="img"
          aria-label={`Trend over the last ${points.length} hours, from ${min} to ${max} ${unit}`}
        >
          <defs>
            <linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--arklife-primary)" stopOpacity="0.22" />
              <stop offset="100%" stopColor="var(--arklife-primary)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[padT, height / 2, height - padB].map((gy) => (
            <line key={gy} x1="0" x2={W} y1={gy} y2={gy} stroke="var(--divider)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={area} fill="url(#trend-fill)" />
          <path d={d} fill="none" stroke="var(--arklife-primary)" strokeWidth="1.75" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="absolute right-0 top-0 -translate-y-1/2 text-meta text-foreground-subtle bg-surface pl-1">
          {max}
        </span>
        <span className="absolute right-0 bottom-0 translate-y-1/2 text-meta text-foreground-subtle bg-surface pl-1">
          {min}
        </span>
      </div>
      <figcaption className="mt-2 flex justify-between text-meta text-foreground-subtle">
        <span>{fmtTime(points[0].recorded_at)}</span>
        <span>{fmtTime(points[mid].recorded_at)}</span>
        <span>{fmtTime(points[points.length - 1].recorded_at)}</span>
      </figcaption>
    </figure>
  );
}

/** Corner brackets around the avatar frame. */
export function CornerFrame({ active }: { active?: boolean }) {
  const c = active ? "border-primary" : "border-primary/45";
  const base = `absolute w-7 h-7 lg:w-9 lg:h-9 ${c} transition-colors duration-300 pointer-events-none z-20`;
  return (
    <>
      <span className={`${base} top-3 left-3 border-t-2 border-l-2 rounded-tl-sm`} />
      <span className={`${base} top-3 right-3 border-t-2 border-r-2 rounded-tr-sm`} />
      <span className={`${base} bottom-3 left-3 border-b-2 border-l-2 rounded-bl-sm`} />
      <span className={`${base} bottom-3 right-3 border-b-2 border-r-2 rounded-br-sm`} />
    </>
  );
}

/** Small status dot. */
export function StatusDot({ state }: { state: "ok" | "warn" | "off" | "busy" }) {
  const cls =
    state === "ok"
      ? "bg-primary"
      : state === "warn"
        ? "bg-warning"
        : state === "busy"
          ? "bg-warning animate-pulse"
          : "bg-foreground-subtle";
  return <span className={`inline-block w-2 h-2 rounded-full shrink-0 ${cls}`} aria-hidden />;
}
