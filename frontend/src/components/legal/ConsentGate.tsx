"use client";
// Blocks the app for a logged-in user who has not accepted the current
// Terms version (e.g. a session renewed by refresh token, or after the Terms
// change). The user either gives explicit consent or signs out.
import React, { useState } from "react";
import { useDispatch } from "react-redux";
import { Loader2 } from "lucide-react";
import { api } from "@/utils/api";
import { login, logout, UserState } from "@/app/Redux/features/userSlice";
import { AppDispatch } from "@/app/Redux/store";
import ConsentCheckbox from "./ConsentCheckbox";

export default function ConsentGate({
  user,
  onSignOut,
}: {
  user: UserState;
  onSignOut: () => void;
}) {
  const dispatch = useDispatch<AppDispatch>();
  const [checked, setChecked] = useState(false);
  const [highlight, setHighlight] = useState(false);
  const [saving, setSaving] = useState(false);

  const accept = async () => {
    if (!checked) {
      setHighlight(true);
      return;
    }
    setSaving(true);
    try {
      const res: any = await api.post("/api/v1/auth/accept-terms", {
        acceptedTerms: true,
      });
      if (res?.success && res?.data) {
        const u = { ...res.data };
        if (!u.id && u._id) u.id = u._id;
        dispatch(login(u));
      }
    } catch {
      /* the api wrapper shows the error */
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] bg-background/95 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="consent-gate-title"
    >
      <div className="ui-panel-elevated w-full max-w-lg rounded-lg p-5 sm:p-6 my-auto">
        <h2 id="consent-gate-title" className="text-lg font-bold mb-1">
          Before you continue
        </h2>
        <p className="text-xs text-foreground-muted mb-4">
          {user.firstName ? `${user.firstName}, please` : "Please"} read and
          accept the Ark Life Terms of Service to keep using the app.
        </p>
        <ConsentCheckbox
          checked={checked}
          onChange={(v) => {
            setChecked(v);
            if (v) setHighlight(false);
          }}
          disabled={saving}
          highlight={highlight}
        />
        <div className="flex justify-end gap-2 mt-5">
          <button
            onClick={() => {
              dispatch(logout());
              onSignOut();
            }}
            disabled={saving}
            className="px-4 py-2 text-sm rounded-md border border-border hover:border-foreground-muted"
          >
            Sign out
          </button>
          <button
            onClick={accept}
            disabled={saving}
            className="px-4 py-2 text-sm rounded-md bg-primary text-background font-semibold flex items-center gap-2 disabled:opacity-60"
          >
            {saving && <Loader2 size={14} className="animate-spin" />} Accept and
            continue
          </button>
        </div>
      </div>
    </div>
  );
}
