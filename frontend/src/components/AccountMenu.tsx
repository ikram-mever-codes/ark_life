"use client";
// Account button + dropdown (sections, settings, log out). Used by the global
// Header and by the avatar dashboard header (TwinNav).
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { ChevronDown } from "lucide-react";
import { RootState, AppDispatch } from "@/app/Redux/store";
import { logout } from "@/app/Redux/features/userSlice";
import { clearTokens } from "@/components/AuthProvider";

export const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Clinical", href: "/clinical" },
  { label: "Avatars", href: "/avatars" },
  { label: "Settings", href: "/settings" },
];

export default function AccountMenu({
  showSectionsOnDesktop = false,
}: {
  /** List the main sections in the menu on every screen size. */
  showSectionsOnDesktop?: boolean;
}) {
  const { user } = useSelector((state: RootState) => state.user);
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!user) return null;

  const handleLogout = () => {
    clearTokens();
    dispatch(logout());
    router.push("/login");
  };

  const item =
    "block px-4 py-2 text-sm text-foreground hover:bg-primary/10 hover:text-primary transition-colors";

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 group rounded-md py-1"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <span className="h-8 w-8 rounded-full bg-primary/15 border border-primary/30 flex items-center justify-center text-primary font-semibold text-xs uppercase">
          {user.firstName?.charAt(0) || "U"}
        </span>
        <span className="text-sm font-medium hidden sm:block text-foreground group-hover:text-primary max-w-[8rem] truncate">
          {user.firstName || "Account"}
        </span>
        <ChevronDown
          size={16}
          className={`text-foreground-muted transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="ui-panel-elevated absolute right-0 mt-2 w-56 rounded-md py-1 shadow-xl z-[80]"
        >
          <div className="px-4 py-2 border-b border-border mb-1">
            <p className="text-meta text-foreground-muted truncate">{user.email}</p>
          </div>
          <div
            className={`border-b border-border mb-1 pb-1 ${showSectionsOnDesktop ? "" : "md:hidden"}`}
          >
            {NAV_ITEMS.map((n) => (
              <Link key={n.href} href={n.href} className={item} onClick={() => setOpen(false)}>
                {n.label}
              </Link>
            ))}
          </div>
          <Link href="/settings" className={item} onClick={() => setOpen(false)}>
            Profile settings
          </Link>
          <button
            onClick={handleLogout}
            className="w-full text-left px-4 py-2 text-sm text-error hover:bg-error/10 transition-colors"
          >
            Log out
          </button>
        </div>
      )}
    </div>
  );
}
