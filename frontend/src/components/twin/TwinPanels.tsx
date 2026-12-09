"use client";
// ═══════════════════════════════════════════════════════════════════════
// Avatar dashboard (ArkLife UI specification, Nov 2026)
//   Header (64px): brand · profile name · profile ID · tabs · account
//   Left  (~26%): Identity · Verification & sync · Avatar readiness
//   Right (~30%): Health overview · Vitals · Daily status
// Health values come only from the data adapter (lib/health) using the
// spec's markers; missing values show "--"; the data origin is always shown.
// ═══════════════════════════════════════════════════════════════════════
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Circle,
  CircleDashed,
  Droplet,
  Heart,
  Loader2,
  Pencil,
  X,
} from "lucide-react";
import { Avatar, AvatarIdentity, updateAvatar } from "@/api/avatars";
import AccountMenu from "@/components/AccountMenu";
import { getAvatarReadiness, ReadinessState } from "@/lib/avatarReadiness";
import {
  formatMarker,
  formatSleep,
  HealthSeriesPoint,
  HealthSnapshot,
  MARKER_INFO,
} from "@/lib/health/markers";
import {
  CornerFrame,
  HudField,
  HudPanel,
  LevelBar,
  MetaLine,
  MetricRow,
  ScoreRing,
  SourceBadge,
  StatLine,
  StatusDot,
  TrendChart,
} from "./Hud";

/** Compact profile ID, e.g. "2847.A9C7". */
export const twinDisplayId = (id: string) =>
  `${id.slice(-8, -4)}.${id.slice(-4)}`.toUpperCase();

// ─── Header ────────────────────────────────────────────────────────────
type TabKey = "overview" | "health" | "avatar" | "legacy" | "settings";

export function TwinNav({ avatar, active }: { avatar: Avatar; active: TabKey }) {
  const tabs: { key: TabKey; label: string; href: string | null }[] = [
    { key: "overview", label: "Overview", href: `/avatars/${avatar._id}/chat` },
    { key: "health", label: "Health", href: "/clinical" },
    { key: "avatar", label: "Avatar", href: `/avatars/${avatar._id}` },
    { key: "legacy", label: "Digital Legacy", href: null },
    { key: "settings", label: "Settings", href: "/settings" },
  ];

  const tabList = (
    <nav
      aria-label="Avatar sections"
      className="flex items-stretch gap-6 lg:gap-8 overflow-x-auto no-scrollbar h-full"
    >
      {tabs.map((t) =>
        t.href ? (
          <Link
            key={t.key}
            href={t.href}
            aria-current={active === t.key ? "page" : undefined}
            className={`relative flex items-center text-[13px] font-medium tracking-[0.06em] uppercase whitespace-nowrap transition-colors ${
              active === t.key ? "text-primary" : "text-foreground-muted hover:text-foreground"
            }`}
          >
            {t.label}
            {active === t.key && (
              <span className="absolute left-0 right-0 bottom-0 h-[2px] rounded-full bg-primary" />
            )}
          </Link>
        ) : (
          <span
            key={t.key}
            title="Coming in a future phase"
            className="flex items-center gap-1.5 text-[13px] font-medium tracking-[0.06em] uppercase whitespace-nowrap text-foreground-subtle cursor-default"
          >
            {t.label}
            <span className="text-meta normal-case tracking-normal border border-border rounded px-1 py-px">
              Soon
            </span>
          </span>
        ),
      )}
    </nav>
  );

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur">
      <div className="flex items-center gap-4 lg:gap-8 h-14 lg:h-16 px-4 lg:px-6">
        {/* Brand · profile name · ID */}
        <div className="flex items-center gap-3 min-w-0 shrink-0">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 shrink-0"
            aria-label="Ark Life home"
          >
            <span className="flex h-8 w-8 items-center justify-center border-2 border-primary rounded-sm">
              <span className="font-bold text-base text-primary">A</span>
            </span>
            <span className="hidden xl:block text-sm font-semibold tracking-[0.16em] uppercase text-foreground">
              Ark Life
            </span>
          </Link>
          <span className="hidden xl:block h-6 w-px bg-border" aria-hidden />
          <div className="min-w-0 leading-tight">
            <p className="font-[family-name:var(--font-display)] text-lg lg:text-xl font-semibold tracking-[0.08em] uppercase truncate max-w-[11rem] sm:max-w-[16rem]">
              {avatar.name}
            </p>
            <p className="text-meta text-foreground-muted tracking-[0.08em]">
              ID: {twinDisplayId(avatar._id)}
            </p>
          </div>
        </div>

        {/* Tabs (desktop) */}
        <div className="hidden lg:flex flex-1 min-w-0 justify-center h-full">{tabList}</div>

        <div className="ml-auto lg:ml-0 shrink-0">
          <AccountMenu showSectionsOnDesktop />
        </div>
      </div>
      {/* Tabs (mobile / tablet): own row, scrollable */}
      <div className="lg:hidden h-11 px-4 border-t border-divider">{tabList}</div>
    </header>
  );
}

// ─── IDENTITY ──────────────────────────────────────────────────────────
export function IdentityPanel({
  avatar,
  onUpdated,
}: {
  avatar: Avatar;
  onUpdated: (a: Avatar) => void;
}) {
  const [editing, setEditing] = useState(false);
  const id = avatar.identity || {};
  return (
    <HudPanel
      title="Identity"
      action={
        <button
          onClick={() => setEditing(true)}
          className="flex items-center gap-1.5 text-meta text-foreground-muted hover:text-primary px-2 py-1 rounded-md border border-border hover:border-primary/40"
          aria-label="Edit identity"
        >
          <Pencil size={12} /> Edit
        </button>
      }
    >
      <div className="grid grid-cols-2 gap-x-4 gap-y-3.5">
        <div className="col-span-2">
          <HudField label="Full name" value={avatar.name} />
        </div>
        <HudField label="Age" value={id.age ?? undefined} />
        <HudField label="Gender" value={id.gender} />
        <div className="col-span-2">
          <HudField label="Location" value={id.location} />
        </div>
        <HudField label="Role" value={id.occupation} />
        <HudField label="Languages" value={id.languages} />
        <HudField label="Height" value={id.height} />
        <HudField label="Weight" value={id.weight} />
      </div>
      {editing && (
        <IdentityEditor
          avatar={avatar}
          onClose={() => setEditing(false)}
          onSaved={(a) => {
            onUpdated(a);
            setEditing(false);
          }}
        />
      )}
    </HudPanel>
  );
}

function IdentityEditor({
  avatar,
  onClose,
  onSaved,
}: {
  avatar: Avatar;
  onClose: () => void;
  onSaved: (a: Avatar) => void;
}) {
  const [form, setForm] = useState<AvatarIdentity>({ ...(avatar.identity || {}) });
  const [name, setName] = useState(avatar.name || "");
  const [saving, setSaving] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Lock page scroll while the dialog is open; Escape closes it.
  useEffect(() => {
    setMounted(true);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  const set = (k: keyof AvatarIdentity) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const fields: { k: keyof AvatarIdentity; label: string; ph: string; type?: string; wide?: boolean }[] = [
    { k: "age", label: "Age", ph: "34", type: "number" },
    { k: "gender", label: "Gender", ph: "Female / Male / …" },
    { k: "location", label: "Location", ph: "Milano, IT", wide: true },
    { k: "occupation", label: "Role", ph: "Creative Director" },
    { k: "languages", label: "Languages", ph: "Italiano, English" },
    { k: "height", label: "Height", ph: "172 cm" },
    { k: "weight", label: "Weight", ph: "68 kg" },
  ];

  const save = async () => {
    setSaving(true);
    try {
      const updated = await updateAvatar(avatar._id, {
        ...(name.trim() ? { name: name.trim() } : {}),
        identity: {
          ...form,
          age:
            form.age === undefined || form.age === null || String(form.age) === ""
              ? null
              : Number(form.age),
        },
      });
      onSaved(updated);
    } catch {
      /* toast shown by api */
    } finally {
      setSaving(false);
    }
  };

  // Rendered into <body> via a portal so no ancestor can clip or cover it.
  if (!mounted) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-overlay backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Edit identity"
    >
      <div
        className="ui-panel-elevated w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain rounded-lg p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="hud-title text-base">Edit identity</h3>
          <button onClick={onClose} className="p-1 text-foreground-muted hover:text-foreground" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <label className="block mb-3">
          <span className="hud-label">Full name</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Nome e cognome"
            maxLength={80}
            autoFocus
            className="mt-1 w-full bg-background border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-primary"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          {fields.map((f) => (
            <label key={f.k} className={f.wide ? "col-span-2" : ""}>
              <span className="hud-label">{f.label}</span>
              <input
                type={f.type || "text"}
                value={(form[f.k] as any) ?? ""}
                onChange={set(f.k)}
                placeholder={f.ph}
                className="mt-1 w-full bg-background border border-border rounded-md px-3 py-2 text-sm outline-none focus:border-primary"
              />
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-2 mt-5">
          <button onClick={onClose} className="px-4 py-2 text-sm rounded-md border border-border">
            Cancel
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="px-4 py-2 text-sm rounded-md bg-primary text-background font-semibold flex items-center gap-2 disabled:opacity-60"
          >
            {saving && <Loader2 size={14} className="animate-spin" />} Save
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}

// ─── VERIFICATION & SYNC ───────────────────────────────────────────────
function StatusRow({
  label,
  state,
  text,
}: {
  label: string;
  state: "ok" | "warn" | "off" | "busy";
  text: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5 border-t border-divider first:border-t-0">
      <span className="text-sm text-foreground-muted">{label}</span>
      <span className="flex items-center gap-2 min-w-0">
        <StatusDot state={state} />
        <span
          className={`text-sm truncate ${state === "ok" ? "text-foreground" : "text-foreground-muted"}`}
        >
          {text}
        </span>
      </span>
    </div>
  );
}

export function VerificationPanel({
  emailVerified,
  consentAcceptedAt,
  documents,
  wearableConnected,
}: {
  emailVerified: boolean;
  consentAcceptedAt?: string | Date | null;
  /** Clinical documents: null while loading */
  documents: { indexed: number; processing: number; failed: number } | null;
  wearableConnected: boolean;
}) {
  const consentDate = consentAcceptedAt
    ? new Date(consentAcceptedAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : null;

  const docs = documents;
  const docState: "ok" | "warn" | "off" | "busy" = !docs
    ? "off"
    : docs.processing > 0
      ? "busy"
      : docs.failed > 0
        ? "warn"
        : docs.indexed > 0
          ? "ok"
          : "off";
  const docText = !docs
    ? "--"
    : docs.processing > 0
      ? `${docs.indexed} indexed · ${docs.processing} processing`
      : docs.failed > 0
        ? `${docs.indexed} indexed · ${docs.failed} failed`
        : docs.indexed > 0
          ? `${docs.indexed} indexed`
          : "No documents";

  return (
    <HudPanel title="Verification & sync">
      <div>
        <StatusRow
          label="Profile"
          state={emailVerified ? "ok" : "warn"}
          text={emailVerified ? "E-mail verified" : "E-mail not verified"}
        />
        <StatusRow
          label="Consent"
          state={consentDate ? "ok" : "warn"}
          text={consentDate ? `Accepted ${consentDate}` : "Not recorded"}
        />
        <StatusRow label="Clinical records" state={docState} text={docText} />
        <StatusRow
          label="Wearable (H600)"
          state={wearableConnected ? "ok" : "off"}
          text={wearableConnected ? "Synced" : "Not connected"}
        />
        <StatusRow label="SPID / CIE" state="off" text="Not linked" />
      </div>
    </HudPanel>
  );
}

// ─── AVATAR READINESS ──────────────────────────────────────────────────
const READY_ICON: Record<ReadinessState, React.ReactNode> = {
  done: <CheckCircle2 size={16} className="text-primary" />,
  partial: <CircleDashed size={16} className="text-warning" />,
  missing: <Circle size={16} className="text-foreground-subtle" />,
};

export function ReadinessPanel({ avatar }: { avatar: Avatar }) {
  const { items, score } = getAvatarReadiness(avatar);
  return (
    <HudPanel
      title="Avatar readiness"
      badge={<span className="hud-metric text-base text-primary">{score}%</span>}
    >
      <div className="h-1 rounded-full bg-divider overflow-hidden mb-4" aria-hidden>
        <div className="h-full bg-primary rounded-full" style={{ width: `${Math.max(2, score)}%` }} />
      </div>
      <ul className="space-y-3">
        {items.map((i) => (
          <li key={i.key} className="flex items-start gap-3">
            <span className="mt-0.5 shrink-0">{READY_ICON[i.state]}</span>
            <div className="min-w-0">
              <p className="text-sm text-foreground">{i.label}</p>
              <p className="text-meta text-foreground-muted">{i.detail}</p>
            </div>
          </li>
        ))}
      </ul>
      <Link
        href={`/avatars/${avatar._id}`}
        className="mt-4 flex items-center justify-center gap-2 w-full py-2 rounded-md border border-border text-sm text-foreground-muted hover:text-primary hover:border-primary/40 transition-colors"
      >
        Configure avatar <ArrowRight size={14} />
      </Link>
    </HudPanel>
  );
}

// ─── HEALTH OVERVIEW / VITALS / DAILY STATUS ───────────────────────────
// Values only from the adapter snapshot; "--" when missing.

const stressLevel = (v: number | null) =>
  v === null ? "--" : v < 35 ? "Low" : v < 65 ? "Moderate" : "High";

export function HealthOverviewPanel({ snapshot }: { snapshot: HealthSnapshot | null }) {
  const s = snapshot;
  return (
    <HudPanel
      title="Health overview"
      badge={<SourceBadge source={s?.source ?? null} />}
      footer={<MetaLine meta={s} />}
    >
      <div className="flex items-center gap-5">
        <div className="flex flex-col items-center shrink-0">
          <ScoreRing value={s?.stress_score ?? null} caption="/ 100" />
          <p className="text-meta text-foreground-muted mt-2 text-center leading-tight">
            Stress index
            <br />
            <span className="text-foreground">{stressLevel(s?.stress_score ?? null)}</span>
          </p>
        </div>
        <div className="grid gap-3.5 min-w-0 flex-1">
          <StatLine
            icon={<Heart size={16} />}
            label="Heart rate"
            value={formatMarker("heart_rate_bpm", s?.heart_rate_bpm)}
            unit={MARKER_INFO.heart_rate_bpm.unit}
          />
          <StatLine
            icon={<Droplet size={16} />}
            label="Blood oxygen"
            value={formatMarker("spo2_pct", s?.spo2_pct)}
            unit={MARKER_INFO.spo2_pct.unit}
          />
          <StatLine
            icon={<Activity size={16} />}
            label="HRV"
            value={formatMarker("hrv_ms", s?.hrv_ms)}
            unit={MARKER_INFO.hrv_ms.unit}
          />
        </div>
      </div>
    </HudPanel>
  );
}

export function VitalsPanel({
  snapshot,
  heartRateSeries,
}: {
  snapshot: HealthSnapshot | null;
  heartRateSeries: HealthSeriesPoint[];
}) {
  const s = snapshot;
  const bp =
    s?.bp_systolic_mmhg != null && s?.bp_diastolic_mmhg != null
      ? `${formatMarker("bp_systolic_mmhg", s.bp_systolic_mmhg)}/${formatMarker("bp_diastolic_mmhg", s.bp_diastolic_mmhg)}`
      : null;
  return (
    <HudPanel
      title="Vitals"
      badge={<SourceBadge source={s?.source ?? null} />}
      footer={
        <>
          Wearable estimates, not clinical measurements. Lab results are in{" "}
          <Link href="/clinical" className="underline hover:text-primary">
            Health › Clinical records
          </Link>
          .
        </>
      }
    >
      <div className="flex items-baseline justify-between mb-2">
        <p className="hud-label">Heart rate · last 24 h</p>
        <p className="text-meta text-foreground-muted">bpm</p>
      </div>
      <TrendChart points={heartRateSeries} unit="bpm" />
      <div className="mt-3">
        <MetricRow label="Blood pressure" value={bp} unit="mmHg" hint={bp ? undefined : "Not measured by the device"} />
        <MetricRow
          label="Respiratory rate"
          value={formatMarker("respiratory_rate_rpm", s?.respiratory_rate_rpm)}
          unit="breaths/min"
        />
        <MetricRow
          label="Body temperature"
          value={formatMarker("body_temp_c", s?.body_temp_c)}
          unit="°C"
        />
      </div>
    </HudPanel>
  );
}

const GOALS = { steps: 8000, kcal: 500, sleepMin: 480 };
const pctOf = (v: number | null | undefined, goal: number) =>
  typeof v === "number" ? Math.round((v / goal) * 100) : null;

export function DailyStatusPanel({ snapshot }: { snapshot: HealthSnapshot | null }) {
  const s = snapshot;
  return (
    <HudPanel
      title="Daily status"
      badge={<SourceBadge source={s?.source ?? null} />}
      footer={`Daily goals: ${GOALS.steps.toLocaleString("en-US")} steps · ${GOALS.kcal} kcal · ${GOALS.sleepMin / 60} h sleep`}
    >
      <div className="space-y-4">
        <LevelBar
          label="Steps"
          pct={pctOf(s?.steps_count, GOALS.steps)}
          status={
            s?.steps_count != null
              ? `${formatMarker("steps_count", s.steps_count)} / ${GOALS.steps.toLocaleString("en-US")}`
              : "--"
          }
        />
        <LevelBar
          label="Active calories"
          pct={pctOf(s?.active_calories_kcal, GOALS.kcal)}
          status={
            s?.active_calories_kcal != null
              ? `${formatMarker("active_calories_kcal", s.active_calories_kcal)} kcal`
              : "--"
          }
        />
        <LevelBar
          label="Sleep"
          pct={pctOf(s?.sleep_duration_min, GOALS.sleepMin)}
          status={formatSleep(s?.sleep_duration_min)}
        />
        <LevelBar
          label="Stress"
          pct={s?.stress_score ?? null}
          status={stressLevel(s?.stress_score ?? null)}
        />
      </div>
    </HudPanel>
  );
}

export { CornerFrame };
