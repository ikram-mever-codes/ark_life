"use client";
// Settings — Profile, Security and Privacy (consent withdrawal, account
// deletion). Same dashboard design as the rest of the app; no fake claims.
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { AlertTriangle, Loader2, Lock, ShieldCheck, Trash2, User, X } from "lucide-react";
import { toast } from "react-hot-toast";
import { RootState, AppDispatch } from "@/app/Redux/store";
import { login, logout } from "@/app/Redux/features/userSlice";
import { changePasswordSubmit, updateDetailedProfileSubmit } from "@/api/auth";
import { api } from "@/utils/api";
import { clearTokens } from "@/components/AuthProvider";
import { LEGAL_ROUTES, OPERATOR } from "@/legal/content";

type Tab = "profile" | "security" | "privacy";

const TABS: { id: Tab; label: string; desc: string; icon: React.ReactNode }[] = [
  { id: "profile", label: "Profile", desc: "Name and e-mail", icon: <User size={18} /> },
  { id: "security", label: "Security", desc: "Password", icon: <Lock size={18} /> },
  { id: "privacy", label: "Privacy", desc: "Consent and your data", icon: <ShieldCheck size={18} /> },
];

const input =
  "mt-1 w-full bg-background border border-border rounded-md px-3 py-2.5 text-sm outline-none focus:border-primary disabled:opacity-60";
const primaryBtn =
  "h-10 px-5 rounded-md bg-primary text-background text-sm font-semibold flex items-center justify-center gap-2 hover:brightness-110 disabled:opacity-50";
const outlineBtn =
  "h-10 px-5 rounded-md border border-border text-sm font-medium text-foreground-muted hover:text-foreground flex items-center justify-center gap-2 disabled:opacity-50";

const errMsg = (e: any, fallback: string) =>
  e?.response?.data?.message || e?.message || fallback;

export default function SettingsPage() {
  const { user } = useSelector((s: RootState) => s.user);
  const [tab, setTab] = useState<Tab>("profile");

  // /settings?tab=privacy opens the Privacy tab (linked from the policy).
  useEffect(() => {
    const t = new URLSearchParams(window.location.search).get("tab");
    if (t === "profile" || t === "security" || t === "privacy") setTab(t);
  }, []);

  const select = (t: Tab) => {
    setTab(t);
    window.history.replaceState(null, "", `/settings?tab=${t}`);
  };

  return (
    <div className="min-h-screen bg-background text-foreground px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div className="max-w-5xl mx-auto">
        <header className="pb-6 mb-6 border-b border-border">
          <p className="hud-label text-primary">Account</p>
          <h1 className="hud-title text-3xl lg:text-4xl mt-1">Settings</h1>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-6">
          <nav aria-label="Settings sections" className="flex lg:flex-col gap-2 overflow-x-auto no-scrollbar">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => select(t.id)}
                aria-current={tab === t.id ? "page" : undefined}
                className={`shrink-0 text-left flex items-center gap-3 px-4 py-3 rounded-[10px] border transition-colors ${
                  tab === t.id
                    ? "border-primary/50 bg-primary/10 text-primary"
                    : "border-border bg-surface text-foreground-muted hover:text-foreground"
                }`}
              >
                {t.icon}
                <span>
                  <span className="block text-sm font-medium">{t.label}</span>
                  <span className="hidden lg:block text-meta text-foreground-subtle">{t.desc}</span>
                </span>
              </button>
            ))}
          </nav>

          <main className="min-w-0">
            {!user ? (
              <div className="twin-card p-8 flex justify-center">
                <Loader2 className="animate-spin text-primary" />
              </div>
            ) : tab === "profile" ? (
              <ProfileTab />
            ) : tab === "security" ? (
              <SecurityTab />
            ) : (
              <PrivacyTab />
            )}
          </main>
        </div>
      </div>
    </div>
  );
}

// ─── Profile ───────────────────────────────────────────────────────────
function ProfileTab() {
  const dispatch = useDispatch<AppDispatch>();
  const { user } = useSelector((s: RootState) => s.user);
  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!firstName.trim()) return toast.error("Please enter your first name");
    setSaving(true);
    try {
      await updateDetailedProfileSubmit({ firstName, lastName }, dispatch);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="twin-card p-5 lg:p-6">
      <h2 className="hud-title text-lg">Profile</h2>
      <p className="text-sm text-foreground-muted mt-1 mb-6">
        This is all the personal data your account holds. Avatar details are edited on
        each avatar.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
        <label>
          <span className="hud-label">First name</span>
          <input className={input} value={firstName} maxLength={60} onChange={(e) => setFirstName(e.target.value)} />
        </label>
        <label>
          <span className="hud-label">Last name</span>
          <input className={input} value={lastName} maxLength={60} onChange={(e) => setLastName(e.target.value)} />
        </label>
        <label className="sm:col-span-2">
          <span className="hud-label">E-mail</span>
          <input className={input} value={user?.email || ""} disabled />
          <span className="text-meta text-foreground-subtle">
            {user?.isEmailVerified ? "Verified" : "Not verified"} · used to sign in
          </span>
        </label>
      </div>
      <div className="mt-6">
        <button onClick={save} disabled={saving} className={primaryBtn}>
          {saving && <Loader2 size={15} className="animate-spin" />} Save changes
        </button>
      </div>
    </section>
  );
}

// ─── Security ──────────────────────────────────────────────────────────
function SecurityTab() {
  const [form, setForm] = useState({ oldPassword: "", newPassword: "", confirmPassword: "" });
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (!form.oldPassword || !form.newPassword) return toast.error("Please fill in all fields");
    if (form.newPassword !== form.confirmPassword) return toast.error("The new passwords don't match");
    setSaving(true);
    try {
      const res: any = await changePasswordSubmit({
        oldPassword: form.oldPassword,
        newPassword: form.newPassword,
      });
      if (res?.success) setForm({ oldPassword: "", newPassword: "", confirmPassword: "" });
    } finally {
      setSaving(false);
    }
  };

  const field = (k: keyof typeof form, label: string, autoComplete: string) => (
    <label>
      <span className="hud-label">{label}</span>
      <input
        type="password"
        autoComplete={autoComplete}
        className={input}
        value={form[k]}
        onChange={(e) => setForm({ ...form, [k]: e.target.value })}
      />
    </label>
  );

  return (
    <section className="twin-card p-5 lg:p-6">
      <h2 className="hud-title text-lg">Password</h2>
      <p className="text-sm text-foreground-muted mt-1 mb-6">
        Use at least 6 characters. A longer password with a mix of letters, numbers and
        symbols is safer.
      </p>
      <div className="grid gap-4 max-w-md">
        {field("oldPassword", "Current password", "current-password")}
        {field("newPassword", "New password", "new-password")}
        {field("confirmPassword", "Repeat new password", "new-password")}
      </div>
      <div className="mt-6">
        <button onClick={save} disabled={saving} className={primaryBtn}>
          {saving && <Loader2 size={15} className="animate-spin" />} Change password
        </button>
      </div>
    </section>
  );
}

// ─── Privacy ───────────────────────────────────────────────────────────
function PrivacyTab() {
  const { user } = useSelector((s: RootState) => s.user);
  const [dialog, setDialog] = useState<null | "withdraw" | "delete">(null);
  const consent = user?.termsConsent;
  const acceptedOn = consent?.acceptedAt
    ? new Date(consent.acceptedAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : null;

  return (
    <div className="space-y-5">
      <section className="twin-card p-5 lg:p-6">
        <h2 className="hud-title text-lg">Your consent</h2>
        <p className="text-sm text-foreground-muted mt-1">
          {acceptedOn
            ? `You accepted the Terms of Service (version ${consent?.version}) on ${acceptedOn}.`
            : "No consent is recorded for this account."}
        </p>
        <p className="text-sm text-foreground-muted mt-3 max-w-2xl">
          You can withdraw your consent at any time. Ark Life then stops processing your
          data and you can't use the app until you accept the Terms again. Your data is
          kept until you delete your account.
        </p>
        <div className="flex flex-wrap gap-3 mt-5">
          <button onClick={() => setDialog("withdraw")} className={outlineBtn}>
            Withdraw consent
          </button>
          <Link href={LEGAL_ROUTES.terms} className={outlineBtn}>
            Terms of Service
          </Link>
          <Link href={LEGAL_ROUTES.privacy} className={outlineBtn}>
            Privacy Policy
          </Link>
        </div>
      </section>

      <section className="twin-card p-5 lg:p-6 border-error/30">
        <h2 className="hud-title text-lg text-error">Delete account</h2>
        <p className="text-sm text-foreground-muted mt-1 max-w-2xl">
          Permanently deletes your account and everything in it: avatars, photos, voice
          recordings and cloned voices, conversations, and all your documents, including
          clinical records. This cannot be undone.
        </p>
        <p className="text-meta text-foreground-subtle mt-2">
          Questions about your data: {OPERATOR.name}.
        </p>
        <div className="mt-5">
          <button
            onClick={() => setDialog("delete")}
            className="h-10 px-5 rounded-md border border-error/50 text-error text-sm font-semibold flex items-center gap-2 hover:bg-error/10"
          >
            <Trash2 size={15} /> Delete my account
          </button>
        </div>
      </section>

      {dialog === "withdraw" && <WithdrawDialog onClose={() => setDialog(null)} />}
      {dialog === "delete" && <DeleteDialog onClose={() => setDialog(null)} />}
    </div>
  );
}

function Dialog({
  title,
  danger,
  onClose,
  children,
}: {
  title: string;
  danger?: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  if (!mounted) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[100] bg-overlay backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="ui-panel-elevated w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-lg p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <h3 className={`hud-title text-base flex items-center gap-2 ${danger ? "text-error" : ""}`}>
            {danger && <AlertTriangle size={18} />} {title}
          </h3>
          <button onClick={onClose} className="p-1 text-foreground-muted hover:text-foreground" aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

function WithdrawDialog({ onClose }: { onClose: () => void }) {
  const dispatch = useDispatch<AppDispatch>();
  const [busy, setBusy] = useState(false);

  const withdraw = async () => {
    setBusy(true);
    try {
      const res: any = await api.post("/api/v1/auth/withdraw-consent");
      // The consent gate takes over the app until consent is given again.
      if (res?.success) dispatch(login(res.data));
    } catch {
      setBusy(false); // the API client already shows the error
    }
  };

  return (
    <Dialog title="Withdraw consent?" onClose={onClose}>
      <p className="text-sm text-foreground-muted">
        Ark Life will stop processing your data. You won't be able to use the app until
        you accept the Terms of Service again. Your data stays stored until you delete
        your account.
      </p>
      <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6">
        <button onClick={onClose} className={`${outlineBtn} flex-1`}>
          Cancel
        </button>
        <button onClick={withdraw} disabled={busy} className={`${primaryBtn} flex-1`}>
          {busy && <Loader2 size={15} className="animate-spin" />} Withdraw consent
        </button>
      </div>
    </Dialog>
  );
}

function DeleteDialog({ onClose }: { onClose: () => void }) {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setBusy(true);
    setError(null);
    try {
      const res: any = await api.delete("/api/v1/auth/account", { data: { password } });
      if (!res?.success) throw new Error(res?.message);
      clearTokens();
      dispatch(logout());
      toast.success("Your account and all its data were deleted.");
      router.replace("/login");
    } catch (e) {
      setError(errMsg(e, "The account could not be deleted."));
      setBusy(false);
    }
  };

  return (
    <Dialog title="Delete your account?" danger onClose={onClose}>
      <p className="text-sm text-foreground-muted">
        This permanently deletes your account, avatars, photos, voice recordings and
        cloned voices, conversations and documents. It cannot be undone.
      </p>
      <label className="block mt-4">
        <span className="hud-label">Your password</span>
        <input
          type="password"
          autoComplete="current-password"
          autoFocus
          className={input}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <label className="flex items-start gap-2 mt-4 text-sm text-foreground-muted cursor-pointer">
        <input
          type="checkbox"
          className="mt-0.5 accent-[var(--error)]"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        I understand that all my data will be permanently deleted.
      </label>
      {error && <p className="text-sm text-error mt-3">{error}</p>}
      <div className="flex flex-col-reverse sm:flex-row gap-3 mt-6">
        <button onClick={onClose} className={`${outlineBtn} flex-1`}>
          Cancel
        </button>
        <button
          onClick={remove}
          disabled={busy || !password || !confirmed}
          className="flex-1 h-10 px-5 rounded-md bg-error text-background text-sm font-semibold flex items-center justify-center gap-2 hover:brightness-110 disabled:opacity-40"
        >
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Trash2 size={15} />} Delete
          permanently
        </button>
      </div>
    </Dialog>
  );
}
