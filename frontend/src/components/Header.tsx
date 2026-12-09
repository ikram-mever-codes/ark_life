"use client";
import React from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/app/Redux/store";
import Link from "next/link";
import { usePathname } from "next/navigation";
import AccountMenu, { NAV_ITEMS } from "@/components/AccountMenu";

// The three product areas (Clinical / Avatar / Biometric) are kept separate.
const Header: React.FC = () => {
  const { user } = useSelector((state: RootState) => state.user);
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center border-2 border-primary rounded-sm">
            <span className="font-bold text-base text-primary">A</span>
          </span>
          <span className="text-lg font-semibold tracking-[0.14em] uppercase text-foreground">
            Ark Life
          </span>
        </Link>

        {user && (
          <nav className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const active = pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`text-sm font-medium transition-colors ${
                    active ? "text-primary" : "text-foreground-muted hover:text-foreground"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className="flex items-center gap-4">
          {!user ? (
            <>
              <Link
                href="/login"
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                Sign in
              </Link>
              <Link
                href="/signup"
                className="bg-primary px-4 py-2 text-sm font-semibold text-background rounded-md hover:bg-[var(--arklife-primary-hover)] transition-colors"
              >
                Get started
              </Link>
            </>
          ) : (
            <AccountMenu />
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
