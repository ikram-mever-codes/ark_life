"use client";
// Avatar list — same dashboard language as the Overview (dark cards, one
// teal accent, readable type, plain wording).
import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Plus,
  X,
  ImageIcon,
  Mic,
  Play,
  Loader2,
  MessageSquare,
  Settings2,
  UserRound,
  Trash2,
} from "lucide-react";
import {
  listAvatars,
  createAvatar,
  deleteAvatar,
  testAvatarSpeech,
  Avatar,
} from "@/api/avatars";
import { toast } from "react-hot-toast";
import Link from "next/link";
import Loading from "@/app/loading";
import { getAssetUrl } from "./[id]/page";
import { getAvatarReadiness } from "@/lib/avatarReadiness";
import { twinDisplayId } from "@/components/twin/TwinPanels";

const AvatarsPage = () => {
  const [avatars, setAvatars] = useState<Avatar[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [form, setForm] = useState({ name: "", description: "" });

  const fetchAvatars = async () => {
    try {
      setAvatars(await listAvatars());
    } catch {
      /* toast shown by api */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAvatars();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error("Please enter a name");
    setIsCreating(true);
    try {
      await createAvatar({ name: form.name.trim(), description: form.description.trim() });
      setForm({ name: "", description: "" });
      setShowModal(false);
      fetchAvatars();
    } catch {
      /* handled by api */
    } finally {
      setIsCreating(false);
    }
  };

  if (loading) return <Loading />;

  const ready = avatars.filter((a) => getAvatarReadiness(a).chatReady).length;
  const inProgress = avatars.length - ready;

  return (
    <div className="min-h-screen bg-background text-foreground px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div className="max-w-7xl mx-auto space-y-6 lg:space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-border">
          <div>
            <p className="hud-label text-primary">Avatar area</p>
            <h1 className="hud-title text-3xl lg:text-4xl mt-1">Your avatars</h1>
            <p className="text-sm text-foreground-muted mt-2 max-w-xl">
              Each avatar has its own portrait, voice and knowledge. Open one to talk
              to it or to finish its setup.
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            className="w-full sm:w-auto justify-center bg-primary text-background px-5 h-11 rounded-md font-semibold text-sm flex items-center gap-2 hover:brightness-110 transition"
          >
            <Plus size={16} strokeWidth={2.5} /> New avatar
          </button>
        </header>

        <div className="grid grid-cols-3 gap-3 lg:gap-5">
          <StatCard label="Avatars" value={avatars.length} />
          <StatCard label="Ready to talk" value={ready} accent />
          <StatCard label="Setup in progress" value={inProgress} />
        </div>

        {avatars.length === 0 ? (
          <div className="twin-card py-16 px-6 text-center flex flex-col items-center gap-3">
            <UserRound size={40} strokeWidth={1} className="text-foreground-subtle" />
            <p className="text-base text-foreground">No avatars yet</p>
            <p className="text-sm text-foreground-muted max-w-sm">
              Create your first avatar, then add a portrait and a voice sample.
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="mt-2 bg-primary text-background px-5 h-10 rounded-md font-semibold text-sm flex items-center gap-2 hover:brightness-110"
            >
              <Plus size={16} /> New avatar
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-5">
            {avatars.map((avatar) => (
              <AvatarCard key={avatar._id} avatar={avatar} onDelete={fetchAvatars} />
            ))}
          </div>
        )}
      </div>

      {showModal && (
        <NewAvatarDialog
          form={form}
          setForm={setForm}
          isCreating={isCreating}
          onSubmit={handleCreate}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
};

function NewAvatarDialog({
  form,
  setForm,
  isCreating,
  onSubmit,
  onClose,
}: {
  form: { name: string; description: string };
  setForm: (f: { name: string; description: string }) => void;
  isCreating: boolean;
  onSubmit: (e: React.FormEvent) => void;
  onClose: () => void;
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
      className="fixed inset-0 bg-overlay backdrop-blur-sm flex items-center justify-center z-[100] p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="New avatar"
    >
      <div
        className="ui-panel-elevated w-full max-w-lg p-6 rounded-lg relative max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-foreground-muted hover:text-foreground"
          aria-label="Close"
        >
          <X size={20} />
        </button>
        <h2 className="hud-title text-xl">New avatar</h2>
        <p className="text-sm text-foreground-muted mt-1 mb-6">
          You can add the portrait, voice and documents in the next step.
        </p>
        <form onSubmit={onSubmit} className="space-y-5">
          <label className="block">
            <span className="hud-label">Name</span>
            <input
              autoFocus
              required
              maxLength={80}
              className="mt-1 w-full bg-background border border-border rounded-md px-3 py-2.5 outline-none focus:border-primary text-sm"
              placeholder="e.g. Marco Rossi"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
          <label className="block">
            <span className="hud-label">About this person (optional)</span>
            <textarea
              className="mt-1 w-full bg-background border border-border rounded-md px-3 py-2.5 h-28 outline-none focus:border-primary text-sm resize-none"
              placeholder="Personality, way of speaking, life story… The AI uses this to answer like them."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <div className="pt-2 flex flex-col-reverse sm:flex-row gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 h-11 rounded-md border border-border text-foreground-muted text-sm font-medium hover:text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating}
              className="flex-1 h-11 rounded-md bg-primary text-background text-sm font-semibold hover:brightness-110 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isCreating && <Loader2 size={15} className="animate-spin" />}
              {isCreating ? "Creating…" : "Create avatar"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  );
}

const AvatarCard = ({ avatar, onDelete }: { avatar: Avatar; onDelete: () => void }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const { chatReady, score } = getAvatarReadiness(avatar);

  const status = chatReady
    ? { label: "Ready", cls: "text-primary", dot: "bg-primary" }
    : avatar.status === "training"
      ? { label: "Processing", cls: "text-warning", dot: "bg-warning animate-pulse" }
      : { label: "Setup needed", cls: "text-foreground-muted", dot: "bg-foreground-subtle" };

  const handleTestSpeech = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (!avatar.voiceId) return toast.error("The voice is not synced yet");
    setIsPlaying(true);
    try {
      const audioBlob = await testAvatarSpeech(
        avatar.voiceId,
        `Ciao, sono ${avatar.name}. Questa è la mia voce.`,
      );
      const audioUrl = URL.createObjectURL(audioBlob);
      const audio = new Audio(audioUrl);
      audio.onended = () => {
        URL.revokeObjectURL(audioUrl);
        setIsPlaying(false);
      };
      audio.play().catch(() => setIsPlaying(false));
    } catch {
      setIsPlaying(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    if (
      confirm(
        `Delete the avatar "${avatar.name}"? Its photos, voice and chat history will be removed. This cannot be undone.`,
      )
    ) {
      try {
        await deleteAvatar(avatar._id);
        onDelete();
      } catch {}
    }
  };

  return (
    <article className="group twin-card overflow-hidden hover:border-primary/35 transition-colors flex flex-col">
      <div className="relative aspect-[4/5] w-full bg-surface-elevated overflow-hidden">
        {avatar.heroImageUrl ? (
          <img
            src={getAssetUrl(avatar.heroImageUrl)}
            className="w-full h-full object-cover object-[50%_22%] transition-transform duration-700 group-hover:scale-[1.03]"
            alt={`Portrait of ${avatar.name}`}
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-foreground-subtle">
            <UserRound size={48} strokeWidth={1} />
            <span className="text-sm">No portrait yet</span>
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-background/80 to-transparent pointer-events-none" />

        <div className="absolute top-3 left-3 flex items-center gap-2 px-2.5 py-1 bg-background/75 backdrop-blur-md border border-border rounded-full">
          <span className={`w-2 h-2 rounded-full ${status.dot}`} />
          <span className={`text-meta font-semibold uppercase tracking-wider ${status.cls}`}>
            {status.label}
          </span>
        </div>

        <button
          onClick={handleDelete}
          className="absolute top-3 right-3 p-2 bg-background/75 backdrop-blur-md text-foreground-muted hover:text-error rounded-full border border-border transition-colors opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus:opacity-100"
          aria-label={`Delete ${avatar.name}`}
          title="Delete avatar"
        >
          <Trash2 size={14} />
        </button>

        {avatar.voiceId && (
          <button
            onClick={handleTestSpeech}
            disabled={isPlaying}
            className="absolute bottom-3 left-3 h-10 w-10 flex items-center justify-center bg-background/70 backdrop-blur-md border border-primary/40 rounded-full text-primary hover:bg-primary hover:text-background transition-colors"
            aria-label={`Play ${avatar.name}'s voice`}
            title="Play voice sample"
          >
            {isPlaying ? <Loader2 size={16} className="animate-spin" /> : <Play size={16} className="fill-current" />}
          </button>
        )}
      </div>

      <div className="p-4 flex flex-col gap-4 flex-1">
        <div className="min-w-0">
          <h3 className="font-[family-name:var(--font-display)] text-lg font-semibold tracking-wide uppercase truncate">
            {avatar.name}
          </h3>
          <p className="text-meta text-foreground-muted mt-0.5">ID: {twinDisplayId(avatar._id)}</p>
          <div className="flex items-center gap-4 mt-3 text-sm text-foreground-muted">
            <span className="flex items-center gap-1.5" title="Photos">
              <ImageIcon size={14} /> {avatar.photoUrls?.length || 0}
            </span>
            <span className="flex items-center gap-1.5" title="Voice samples">
              <Mic size={14} /> {avatar.voiceSampleUrls?.length || 0}
            </span>
            <span className="ml-auto text-meta">Setup {score}%</span>
          </div>
          <div className="h-1 rounded-full bg-divider overflow-hidden mt-2" aria-hidden>
            <div className="h-full bg-primary rounded-full" style={{ width: `${Math.max(2, score)}%` }} />
          </div>
        </div>

        <div className="flex gap-2 mt-auto">
          <Link
            href={`/avatars/${avatar._id}`}
            className="flex-1 flex items-center justify-center gap-2 border border-border h-10 rounded-md text-sm font-medium text-foreground-muted hover:text-primary hover:border-primary/40 transition-colors"
          >
            <Settings2 size={15} /> Setup
          </Link>
          <Link
            href={`/avatars/${avatar._id}/chat`}
            className={`flex-1 flex items-center justify-center gap-2 h-10 rounded-md text-sm font-semibold transition ${
              chatReady
                ? "bg-primary text-background hover:brightness-110"
                : "border border-border text-foreground-muted hover:text-foreground"
            }`}
          >
            <MessageSquare size={15} /> Open
          </Link>
        </div>
      </div>
    </article>
  );
};

const StatCard = ({ label, value, accent }: { label: string; value: number; accent?: boolean }) => (
  <div className="twin-card p-4 lg:p-5">
    <p className="hud-label">{label}</p>
    <p className={`hud-metric text-2xl lg:text-3xl leading-none mt-2 ${accent ? "text-primary" : "text-foreground"}`}>
      {value}
    </p>
  </div>
);

export default AvatarsPage;
