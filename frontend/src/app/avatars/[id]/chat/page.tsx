"use client";
// ═══════════════════════════════════════════════════════════════════════
// Avatar Overview — the dashboard from the ArkLife UI specification:
//   Desktop: 3 columns (~26% / ~44% / ~30%) under a 64px header.
//     left   Identity · Verification & sync · Avatar readiness
//     center vertical avatar frame (corner brackets) with the conversation
//            and the voice / text controls at its bottom
//     right  Health overview · Vitals · Daily status
//   Mobile: Header → Avatar → Health overview → Vitals → Identity & readiness
// ═══════════════════════════════════════════════════════════════════════

import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { prepareSpeech, splitForSpeech } from "@/utils/util";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  Send,
  Mic,
  MicOff,
  Loader2,
  UserRound,
  X,
  Volume2,
  VolumeX,
  Square,
  Maximize2,
  Settings2,
} from "lucide-react";
import { useSelector } from "react-redux";
import { RootState } from "@/app/Redux/store";
import {
  CornerFrame,
  DailyStatusPanel,
  HealthOverviewPanel,
  IdentityPanel,
  ReadinessPanel,
  TwinNav,
  VerificationPanel,
  VitalsPanel,
} from "@/components/twin/TwinPanels";
import { toast } from "react-hot-toast";
import MedicalNotice from "@/components/legal/MedicalNotice";
import { getAvatarById, testAvatarSpeech, Avatar } from "@/api/avatars";
import { getVault, VaultData } from "@/api/memory";
import { getAssetUrl } from "../page";
import { getChatHistory, sendMessageToAvatar, ChatMessage } from "@/api/chat";
import { useHealthData } from "@/lib/health/useHealthData";
import { getAvatarReadiness } from "@/lib/avatarReadiness";

type EngineState = "idle" | "speaking" | "listening";
/** A message in the thread; `failed` is set when it got no reply. */
type ThreadMessage = ChatMessage & { failed?: string };

const AvatarChatPage = () => {
  const { id } = useParams();
  const router = useRouter();

  const [avatar, setAvatar] = useState<Avatar | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [vault, setVault] = useState<VaultData | null>(null);

  const [messages, setMessages] = useState<ThreadMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [engineState, setEngineState] = useState<EngineState>("idle");

  const [audioFailed, setAudioFailed] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  const [readerOpen, setReaderOpen] = useState(false); // full-answer reader
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setReaderOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const user = useSelector((s: RootState) => s.user.user);

  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  // Voice input language (Italian by default — ArkLife users are mostly Italian).
  const [speechLang, setSpeechLang] = useState<"it-IT" | "en-US">("it-IT");
  useEffect(() => {
    try {
      const saved = localStorage.getItem("arklife_voice_lang");
      if (saved === "it-IT" || saved === "en-US") setSpeechLang(saved);
    } catch {}
  }, []);
  const [videoBroken, setVideoBroken] = useState(false);
  const recognitionRef = useRef<any>(null);
  const interimTextRef = useRef("");

  const threadRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  // Health data: only through the adapter layer (lib/health).
  const health = useHealthData(avatar?._id);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await getAvatarById(id as string);
        setAvatar(data);
        try {
          setMessages(await getChatHistory(id as string));
        } catch {}
      } catch (err) {
        setLoadError(true);
        toast.error("Could not load this avatar. Returning to the list.");
        router.push("/avatars");
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [id, router]);

  // Clinical documents status for the "Verification & sync" card.
  useEffect(() => {
    getVault()
      .then(setVault)
      .catch(() => setVault(null));
  }, []);

  const documents = useMemo(() => {
    if (!vault) return null;
    const clinical = (vault.files || []).filter((f: any) => f.category === "clinical");
    return {
      indexed: clinical.filter((f: any) => f.status === "indexed").length,
      failed: clinical.filter((f: any) => f.status === "failed").length,
      processing: clinical.filter(
        (f: any) => f.status !== "indexed" && f.status !== "failed",
      ).length,
    };
  }, [vault]);

  // Thread: scroll only its own container (scrollIntoView would also jump
  // the whole page on mobile).
  useEffect(() => {
    const el = threadRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, isSending, loading]);

  /* ── Master video playback — driven by engineState, which only becomes
   * "speaking" on the audio element's real `onplaying` event. The <video>
   * stays mounted and pre-buffered; only opacity and play/pause change. */
  useEffect(() => {
    const video = videoElRef.current;
    if (!video || !avatar?.masterVideoUrl || videoBroken) return;
    if (engineState === "speaking") {
      video.currentTime = 0;
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [engineState, avatar?.masterVideoUrl, videoBroken]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
      }
    };
  }, []);

  /* ── Voice playback: chunked & pipelined ───────────────────────────
   * The full answer is shown immediately; the speech text is split into
   * sentence chunks, the first short so the voice starts fast, each next
   * chunk fetched while the current one plays. `speechGenRef` cancels an
   * older reply when a new one starts. */
  const speechGenRef = useRef(0);

  const stopSpeech = useCallback(() => {
    speechGenRef.current++;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
    }
    setEngineState("idle");
  }, []);

  const playBlob = useCallback(
    (blob: Blob, gen: number) =>
      new Promise<boolean>((resolve) => {
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        audioRef.current = audio;
        const done = (ok: boolean) => {
          URL.revokeObjectURL(url);
          resolve(ok);
        };
        audio.onplaying = () => {
          if (gen === speechGenRef.current) setEngineState("speaking");
        };
        audio.onended = () => done(true);
        audio.onerror = () => done(false);
        audio.onpause = () => {
          if (gen !== speechGenRef.current) done(false);
        };
        audio.play().catch(() => done(false));
      }),
    [],
  );

  const speakReply = useCallback(
    async (markdown: string, voiceId?: string) => {
      const gen = ++speechGenRef.current;
      if (audioRef.current) audioRef.current.pause();
      setAudioFailed(false);
      setAudioError(null);

      const chunks = splitForSpeech(prepareSpeech(markdown));
      if (!voiceId || chunks.length === 0) {
        setEngineState("idle");
        return;
      }

      const fetchChunk = (i: number) =>
        testAvatarSpeech(voiceId, chunks[i], { silent: true });

      let next: Promise<Blob> = fetchChunk(0);
      for (let i = 0; i < chunks.length; i++) {
        let blob: Blob;
        try {
          blob = await next;
        } catch (err: any) {
          if (gen === speechGenRef.current) {
            setAudioFailed(true);
            setAudioError(err?.message || "Voice generation failed");
            setEngineState("idle");
          }
          return;
        }
        if (gen !== speechGenRef.current) return;
        if (i + 1 < chunks.length) {
          next = fetchChunk(i + 1);
          next.catch(() => {});
        }
        const ok = await playBlob(blob, gen);
        if (gen !== speechGenRef.current) return;
        if (!ok) {
          setAudioFailed(true);
          break;
        }
      }
      if (gen === speechGenRef.current) setEngineState("idle");
    },
    [playBlob],
  );

  useEffect(() => () => stopSpeech(), [stopSpeech]);

  /* ── Core send — shared by text input and voice transcript ──────── */
  const dispatchMessage = async (text: string, retryId?: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;
    // Retrying: drop the failed copy, it is sent again below.
    if (retryId) setMessages((prev) => prev.filter((m) => m._id !== retryId));

    const userMsg: ThreadMessage = {
      _id: `local_${Date.now()}`,
      role: "user",
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsSending(true);
    setEngineState("listening");

    try {
      const res: any = await sendMessageToAvatar(id as string, trimmed);
      const replyText: string = res?.data?.reply ?? res?.reply ?? "";
      const voiceId: string | undefined =
        res?.data?.voiceId ?? res?.voiceId ?? avatar?.voiceId;

      setMessages((prev) => [
        ...prev,
        {
          _id: `local_reply_${Date.now()}`,
          role: "avatar",
          text: replyText,
          createdAt: new Date().toISOString(),
          sources: res?.data?.sources ?? [],
        },
      ]);

      if (replyText) speakReply(replyText, voiceId);
      else setEngineState("idle");
    } catch (err: any) {
      // Keep the question visible, marked as not sent, with the reason.
      const reason: string =
        err?.response?.data?.message || err?.message || "No reply was received.";
      setMessages((prev) =>
        prev.map((m) => (m._id === userMsg._id ? { ...m, failed: reason } : m)),
      );
      setEngineState("idle");
    } finally {
      setIsSending(false);
    }
  };

  const handleSend = () => dispatchMessage(inputText);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  /* ── Voice input — Web Speech API, sent through the text pipeline ── */
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSpeechSupported(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = speechLang;

    recognition.onresult = (event: any) => {
      let interim = "";
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) final += transcript;
        else interim += transcript;
      }
      interimTextRef.current = final || interim;
      setInputText(final || interim);
    };
    recognition.onerror = (event: any) => {
      if (event.error === "not-allowed") toast.error("Microphone access denied");
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    return () => recognition.stop();
  }, [speechLang]);

  const toggleListening = () => {
    if (!speechSupported) {
      toast.error("Voice input isn't supported in this browser");
      return;
    }
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      const finalText = interimTextRef.current.trim();
      if (finalText) {
        dispatchMessage(finalText);
        interimTextRef.current = "";
      }
    } else {
      setInputText("");
      interimTextRef.current = "";
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch {
        // recognition already active — ignore
      }
    }
  };

  /* ── Guards ───────────────────────────────────────────────────────── */
  if (loading) {
    return (
      <div className="h-[100dvh] bg-background flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={36} />
      </div>
    );
  }
  if (!avatar || loadError) return null;

  const { chatReady } = getAvatarReadiness(avatar);

  const status: { label: string; tone: "ok" | "busy" | "live" | "off" } = !chatReady
    ? { label: "Not configured", tone: "off" }
    : isListening
      ? { label: "Listening", tone: "live" }
      : isSending || engineState === "listening"
        ? { label: "Thinking", tone: "busy" }
        : engineState === "speaking"
          ? { label: "Speaking", tone: "live" }
          : { label: "Ready", tone: "ok" };
  const statusDot =
    status.tone === "ok"
      ? "bg-primary"
      : status.tone === "live"
        ? "bg-primary animate-pulse"
        : status.tone === "busy"
          ? "bg-warning animate-pulse"
          : "bg-foreground-subtle";

  const showMasterVideo =
    engineState === "speaking" && !!avatar.masterVideoUrl && !videoBroken;
  const lastReply = [...messages].reverse().find((m) => m.role === "avatar");
  const portrait = avatar.heroImageUrl ? getAssetUrl(avatar.heroImageUrl) : null;

  return (
    <div className="twin-page w-full min-w-0 overflow-x-hidden bg-background text-foreground scrollbar-theme">
      <TwinNav avatar={avatar} active="overview" />

      <div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-[minmax(0,26fr)_minmax(0,44fr)_minmax(0,30fr)] gap-4 lg:gap-5 p-4 lg:p-5 lg:h-[calc(100dvh-4rem)]"
      >
        {/* ── LEFT — identity & readiness ─────────────────────────────── */}
        <aside
          aria-label="Identity and readiness"
          className="order-3 lg:order-1 flex flex-col gap-4 lg:gap-5 min-h-0 lg:overflow-y-auto lg:pr-1"
        >
          <IdentityPanel avatar={avatar} onUpdated={(a) => setAvatar(a)} />
          <VerificationPanel
            emailVerified={!!user?.isEmailVerified}
            consentAcceptedAt={user?.termsConsent?.acceptedAt ?? null}
            documents={documents}
            wearableConnected={health.snapshot?.source === "h600_wearable"}
          />
          <ReadinessPanel avatar={avatar} />
        </aside>

        {/* ── CENTER — avatar frame + conversation & controls ─────────── */}
        <section
          aria-label={`${avatar.name} avatar`}
          className="order-1 md:col-span-2 lg:col-span-1 lg:order-2 relative min-h-0 flex flex-col gap-3 lg:block"
        >
          {/* Frame: vertical; fills the column on desktop. */}
          <div className="relative w-full max-w-[440px] mx-auto aspect-[4/5] lg:max-w-none lg:aspect-auto lg:absolute lg:inset-0 rounded-[10px] overflow-hidden border border-border bg-surface">
            <div
              className="absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse 70% 55% at 50% 35%, rgb(var(--accent-rgb) / 0.08), transparent 70%)",
              }}
              aria-hidden
            />
            {portrait ? (
              <motion.img
                src={portrait}
                alt={`Portrait of ${avatar.name}`}
                className="absolute inset-0 w-full h-full object-cover object-[50%_22%]"
                animate={{ opacity: showMasterVideo ? 0 : 1 }}
                transition={{ duration: 0.15 }}
              />
            ) : (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-foreground-subtle">
                <UserRound size={56} strokeWidth={1} />
                <span className="text-sm">No portrait yet</span>
              </div>
            )}
            {avatar.masterVideoUrl && (
              <motion.video
                ref={videoElRef}
                src={avatar.masterVideoUrl}
                className="absolute inset-0 w-full h-full object-cover object-[50%_22%]"
                animate={{ opacity: showMasterVideo ? 1 : 0 }}
                transition={{ duration: 0.15 }}
                loop
                muted
                playsInline
                preload="auto"
                onError={() => setVideoBroken(true)}
              />
            )}
            <CornerFrame active={status.tone === "live"} />
            <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-background/90 via-background/40 to-transparent pointer-events-none z-10" />

            {/* Status pill */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 bg-background/75 backdrop-blur-md border border-border px-3 py-1 rounded-full">
              <span className={`w-2 h-2 rounded-full ${statusDot}`} />
              <span className="text-meta font-semibold uppercase tracking-[0.12em] text-foreground">
                {status.label}
              </span>
            </div>

            {!chatReady && (
              <div className="absolute inset-x-4 bottom-4 lg:bottom-auto lg:top-1/2 lg:-translate-y-1/2 z-30 mx-auto max-w-sm text-center rounded-[10px] border border-border bg-background/85 backdrop-blur-md p-4">
                <p className="text-sm text-foreground font-medium">
                  {avatar.name} is not configured yet
                </p>
                <p className="text-meta text-foreground-muted mt-1">
                  Add a portrait and a voice sample, then sync the voice to start
                  the conversation.
                </p>
                <Link
                  href={`/avatars/${avatar._id}`}
                  className="mt-3 inline-flex items-center gap-2 bg-primary text-background px-4 py-2 rounded-md text-sm font-semibold hover:brightness-110"
                >
                  <Settings2 size={15} /> Finish setup
                </Link>
              </div>
            )}
          </div>

          {/* Conversation + controls: below the frame on mobile, docked at the
              bottom of the frame on desktop. */}
          <div className="relative z-30 lg:absolute lg:left-4 lg:right-4 lg:bottom-4 rounded-[10px] border border-border bg-surface lg:bg-background/80 lg:backdrop-blur-md flex flex-col min-h-0 lg:max-h-[calc(100%-5rem)]">
            <div className="flex items-center justify-between gap-2 px-4 pt-3 pb-2 shrink-0">
              <span className="hud-label flex items-center gap-1.5">
                {audioFailed ? <VolumeX size={13} /> : <Volume2 size={13} />}
                Conversation
                {messages.length > 0 && (
                  <span className="text-foreground-subtle normal-case tracking-normal font-normal">
                    · {messages.length}
                  </span>
                )}
              </span>
              <div className="flex items-center gap-1.5">
                {engineState === "speaking" && (
                  <button
                    onClick={stopSpeech}
                    className="flex items-center gap-1 text-meta uppercase tracking-wider px-2 py-1 rounded border border-border hover:border-error/60 hover:text-error"
                    aria-label="Stop voice"
                  >
                    <Square size={11} /> Stop
                  </button>
                )}
                {lastReply && (
                  <button
                    onClick={() => setReaderOpen(true)}
                    className="p-1.5 rounded border border-border text-foreground-muted hover:text-primary hover:border-primary/50"
                    title="Read the full last answer"
                    aria-label="Read the full last answer"
                  >
                    <Maximize2 size={13} />
                  </button>
                )}
              </div>
            </div>

            {audioError && (
              <p className="px-4 pb-2 text-meta text-warning flex items-start gap-1.5 shrink-0">
                <VolumeX size={13} className="mt-px shrink-0" /> {audioError}
              </p>
            )}

            <div
              ref={threadRef}
              className="px-4 min-h-0 max-h-[45vh] lg:max-h-[min(22vh,240px)] overflow-y-auto overscroll-contain space-y-2.5"
            >
              {messages.length === 0 && !isSending ? (
                <p className="text-sm text-foreground-muted pb-1">
                  {chatReady
                    ? `Say hello to ${avatar.name} — type a message or tap the microphone.`
                    : "The conversation starts once the avatar is configured."}
                </p>
              ) : (
                messages.map((m) => (
                  <MessageBubble
                    key={m._id}
                    message={m}
                    onRetry={
                      m.failed && !isSending ? () => dispatchMessage(m.text, m._id) : undefined
                    }
                  />
                ))
              )}
              {isSending && (
                <div className="flex justify-start">
                  <div className="rounded-xl rounded-bl-sm px-3.5 py-2 bg-surface-elevated border border-border text-foreground-muted text-sm flex items-center gap-2">
                    <Loader2 size={14} className="animate-spin" /> {avatar.name} is
                    thinking…
                  </div>
                </div>
              )}
            </div>

            {/* Controls: primary voice button · language · text · send */}
            <div className="px-3 pt-3 pb-2 shrink-0">
              <div className="flex items-center gap-2">
                <button
                  onClick={toggleListening}
                  disabled={isSending || !chatReady}
                  className={`shrink-0 w-11 h-11 rounded-full flex items-center justify-center transition-all disabled:opacity-40 ${
                    isListening
                      ? "bg-error text-background shadow-[0_0_0_4px_rgb(240_97_109/0.25)]"
                      : "bg-primary text-background hover:brightness-110 shadow-[0_0_0_4px_rgb(var(--accent-rgb)/0.15)]"
                  }`}
                  aria-label={isListening ? "Stop recording and send" : "Speak to the avatar"}
                  title={
                    speechSupported
                      ? isListening
                        ? "Tap to send"
                        : "Speak"
                      : "Voice input is not supported in this browser"
                  }
                >
                  {isListening ? <MicOff size={18} /> : <Mic size={18} />}
                </button>
                <button
                  onClick={() => {
                    const next = speechLang === "it-IT" ? "en-US" : "it-IT";
                    setSpeechLang(next);
                    try {
                      localStorage.setItem("arklife_voice_lang", next);
                    } catch {}
                  }}
                  disabled={isListening}
                  className="shrink-0 h-10 px-2.5 rounded-md border border-border text-xs font-semibold text-foreground-muted hover:text-primary hover:border-primary/40 disabled:opacity-40"
                  title="Voice input language"
                  aria-label={`Voice input language: ${speechLang === "it-IT" ? "Italian" : "English"}`}
                >
                  {speechLang === "it-IT" ? "IT" : "EN"}
                </button>
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={isSending || !chatReady}
                  placeholder={
                    !chatReady
                      ? "Finish the avatar setup to chat"
                      : isListening
                        ? "Listening…"
                        : `Message ${avatar.name}…`
                  }
                  aria-label={`Message ${avatar.name}`}
                  className="flex-1 min-w-0 h-10 bg-background border border-border rounded-md px-3.5 text-sm outline-none focus:border-primary/60 transition-colors disabled:opacity-60"
                />
                <button
                  onClick={handleSend}
                  disabled={isSending || !inputText.trim() || !chatReady}
                  className="shrink-0 w-10 h-10 rounded-md border border-primary/50 text-primary flex items-center justify-center disabled:opacity-30 hover:bg-primary hover:text-background transition-colors"
                  aria-label="Send message"
                >
                  {isSending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                </button>
              </div>
              <div className="flex items-start justify-between gap-3 mt-2 px-1">
                {isListening ? (
                  <p className="text-meta text-error flex items-center gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-error animate-pulse" />
                    Recording — tap the microphone to send
                  </p>
                ) : (
                  <MedicalNotice chat />
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ── RIGHT — health & telemetry ─────────────────────────────── */}
        <aside
          aria-label="Health and telemetry"
          className="order-2 lg:order-3 flex flex-col gap-4 lg:gap-5 min-h-0 lg:overflow-y-auto lg:pl-1"
        >
          <HealthOverviewPanel snapshot={health.snapshot} />
          <VitalsPanel snapshot={health.snapshot} heartRateSeries={health.heartRateSeries} />
          <DailyStatusPanel snapshot={health.snapshot} />
        </aside>
      </div>

      {/* ── Full-answer reader ──────────────────────────────────────── */}
      <AnimatePresence>
        {readerOpen && lastReply && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-overlay backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
            onClick={() => setReaderOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={`${avatar.name} — full answer`}
          >
            <div
              className="ui-panel-elevated w-full max-w-3xl max-h-[88vh] rounded-lg flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-5 py-3 border-b border-border shrink-0">
                <span className="hud-title text-sm">{avatar.name} — answer</span>
                <button
                  onClick={() => setReaderOpen(false)}
                  className="text-foreground-muted hover:text-foreground"
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 text-[15px] leading-relaxed">
                <div className="chat-md text-foreground">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>{lastReply.text}</ReactMarkdown>
                </div>
                {lastReply.sources && lastReply.sources.length > 0 && (
                  <p className="mt-4 pt-3 border-t border-border text-xs text-foreground-muted">
                    📄 {lastReply.sources.map((s) => s.fileName).join(" · ")}
                  </p>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style jsx global>{`
        .scrollbar-theme *::-webkit-scrollbar {
          width: 6px;
          height: 6px;
        }
        .scrollbar-theme *::-webkit-scrollbar-track {
          background: transparent;
        }
        .scrollbar-theme *::-webkit-scrollbar-thumb {
          background: var(--border-color-strong);
          border-radius: 999px;
        }
        .scrollbar-theme *::-webkit-scrollbar-thumb:hover {
          background: var(--arklife-primary);
        }
        .scrollbar-theme * {
          scrollbar-width: thin;
          scrollbar-color: var(--border-color-strong) transparent;
        }
      `}</style>
    </div>
  );
};

const MessageBubble = ({
  message,
  onRetry,
}: {
  message: ThreadMessage;
  onRetry?: () => void;
}) => {
  const isUser = message.role === "user";
  return (
    <div className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}>
      <div
        className={`max-w-[88%] min-w-0 break-words rounded-xl px-3.5 py-2 text-sm leading-relaxed ${
          isUser
            ? "bg-primary/15 border border-primary/30 text-foreground rounded-br-sm"
            : "bg-surface-elevated border border-border text-foreground rounded-bl-sm"
        }`}
      >
        {isUser ? (
          <div className="whitespace-pre-wrap">{message.text}</div>
        ) : (
          <div className="chat-md">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{message.text}</ReactMarkdown>
          </div>
        )}
        {!isUser && message.sources && message.sources.length > 0 && (
          <div className="mt-1.5 pt-1.5 border-t border-border text-meta text-foreground-muted">
            📄 {message.sources.map((s) => s.fileName).join(" · ")}
          </div>
        )}
      </div>
      {message.failed && (
        <div className="mt-1 max-w-[88%] flex items-start gap-2 text-meta text-error">
          <span>Not sent · {message.failed}</span>
          {onRetry && (
            <button onClick={onRetry} className="underline hover:text-foreground shrink-0">
              Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default AvatarChatPage;
