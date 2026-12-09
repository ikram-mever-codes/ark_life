// Avatar readiness, shared by the Overview "Avatar readiness" card and the
// Avatar setup page, so both always report the same state.
import type { Avatar } from "@/api/avatars";

export type ReadinessState = "done" | "partial" | "missing";

export interface ReadinessItem {
  key: "voice" | "visual" | "profile";
  label: string;
  state: ReadinessState;
  detail: string;
}

const PROFILE_FIELDS: (keyof NonNullable<Avatar["identity"]>)[] = [
  "age",
  "gender",
  "location",
  "occupation",
  "languages",
  "height",
  "weight",
];

const filled = (v: unknown) =>
  v !== undefined && v !== null && String(v).trim() !== "";

/** Percentage of profile fields filled in (name + persona + identity). */
export function profileCompleteness(avatar: Avatar): number {
  const id = avatar.identity || {};
  const checks = [
    filled(avatar.name),
    filled(avatar.description),
    ...PROFILE_FIELDS.map((k) => filled(id[k])),
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function getAvatarReadiness(avatar: Avatar) {
  const samples = avatar.voiceSampleUrls?.length ?? 0;
  const photos = avatar.photoUrls?.length ?? 0;
  const profile = profileCompleteness(avatar);

  const voice: ReadinessItem = {
    key: "voice",
    label: "Voice sample",
    state: avatar.voiceId ? "done" : samples > 0 ? "partial" : "missing",
    detail: avatar.voiceId
      ? `Voice active · ${samples} ${samples === 1 ? "sample" : "samples"}`
      : samples > 0
        ? `${samples} ${samples === 1 ? "sample" : "samples"} · not synced yet`
        : "No voice sample",
  };

  const visual: ReadinessItem = {
    key: "visual",
    label: "Visual model",
    state: avatar.heroImageUrl ? "done" : photos > 0 ? "partial" : "missing",
    detail: avatar.heroImageUrl
      ? avatar.masterVideoUrl
        ? "Portrait + animation ready"
        : avatar.status === "training"
          ? "Portrait set · animation generating"
          : "Portrait set"
      : photos > 0
        ? `${photos} ${photos === 1 ? "photo" : "photos"} · choose a portrait`
        : "No photo",
  };

  const profileItem: ReadinessItem = {
    key: "profile",
    label: "Profile completeness",
    state: profile >= 100 ? "done" : profile >= 40 ? "partial" : "missing",
    detail: `${profile}% complete`,
  };

  const items = [voice, visual, profileItem];
  const score = Math.round(
    items.reduce(
      (acc, i) =>
        acc +
        (i.key === "profile"
          ? profile / 100
          : i.state === "done"
            ? 1
            : i.state === "partial"
              ? 0.5
              : 0),
      0,
    ) *
      (100 / items.length),
  );

  return {
    items,
    score,
    profile,
    /** Chat needs a portrait and a cloned voice (backend requirement). */
    chatReady: avatar.status === "ready" && !!avatar.voiceId && !!avatar.heroImageUrl,
  };
}
