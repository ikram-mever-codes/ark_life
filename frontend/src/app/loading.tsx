"use client";
import React from "react";

// Full-screen loader. The scan keyframes live in globals.css (no styled-jsx:
// its generated class names caused a server/client hydration mismatch).
const Loading = () => {
  return (
    <div
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background text-foreground"
      role="status"
      aria-live="polite"
    >
      <div className="relative mb-8">
        <div className="flex h-16 w-16 items-center justify-center border-2 border-primary rounded-sm animate-pulse">
          <span className="hud-title text-3xl text-primary normal-case">A</span>
        </div>
        <div className="absolute inset-0 border border-primary rounded-sm animate-ping opacity-20" />
      </div>
      <div className="flex flex-col items-center gap-2">
        <span className="hud-label text-primary">Loading</span>
        <div className="w-48 h-px bg-border relative overflow-hidden">
          <div className="absolute inset-0 bg-primary w-1/3 loader-scan" />
        </div>
      </div>
    </div>
  );
};

export default Loading;
