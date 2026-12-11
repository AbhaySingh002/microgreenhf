"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { MotionConfig } from "motion/react";
import { FastForward, RotateCcw, Smartphone, Wifi, WifiOff } from "lucide-react";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { MghfLogo } from "@/components/layout/MghfLogo";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { LOS_STAGE_ORDER } from "@/lib/formatters";
import { cn } from "@/lib/cn";
import type { LosStageId, StaffRole } from "@/types/los";

const QUICK_FLOWS = [
  { href: "/", label: "Home" },
  { href: "/leads/new", label: "+ Customer" },
  { href: "/applications/555000100816", label: "Divy File" },
  { href: "/applications/555000100816/workspace", label: "4-Step Tasks" },
  { href: "/applications/555000100824/kfs-sanction", label: "RBI KFS" },
  { href: "/applications/555000100824/disbursement", label: "Payout" },
  { href: "/tools/emi-calculator", label: "EMI / FOIR" },
];

/**
 * Wraps the mobile LOS in a board-ready device frame on desktop (>= md)
 * while staying full-bleed native on mobile screens (< md).
 */
export function MobileFrameShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { t } = useTranslation();
  const {
    resetDemoState,
    getAppById,
    advanceStage,
    activeRole,
    setActiveRole,
    isOffline,
    setOfflineMode,
  } = useLosStore();
  const [resetToast, setResetToast] = useState(false);

  // Extract active appId when viewing /applications/[id]... so Board Presenters can preview stages safely
  const appMatch = pathname.match(/^\/applications\/([^/]+)/);
  const activeApp = appMatch && appMatch[1] ? getAppById(appMatch[1]) : undefined;

  const handleReset = () => {
    resetDemoState();
    setResetToast(true);
    setTimeout(() => setResetToast(false), 2200);
  };

  return (
    <MotionConfig reducedMotion="user">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-brand focus:px-3 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        {t.brand.skipToContent}
      </a>

      <div className="min-h-dvh bg-canvas md:flex md:flex-col md:items-center md:justify-start md:bg-slate-200/75 md:px-4 md:py-5">
        {/* Desktop-only Board Presentation Control Bar */}
        <div className="hidden w-full max-w-[1040px] flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border bg-surface px-4 py-2.5 shadow-xs md:mb-4 md:flex">
          <div className="flex items-center gap-2.5">
            <MghfLogo />
            <span className="inline-flex items-center gap-1 rounded-full bg-brand-tint px-2.5 py-0.5 text-xs font-semibold text-brand">
              <Smartphone className="h-3.5 w-3.5" />
              {t.brand.demoPresenter}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {QUICK_FLOWS.map((flow) => {
              const active =
                flow.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(flow.href);
              return (
                <Link
                  key={flow.href}
                  href={flow.href}
                  className={cn(
                    "rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
                    active
                      ? "bg-brand text-white"
                      : "bg-surface-subtle text-ink-muted hover:bg-slate-200 hover:text-ink"
                  )}
                >
                  {flow.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {/* Thin Role Switcher (TODO: Replace with backend JWT role claims) */}
            <label className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-subtle px-2 py-1 text-xs font-medium text-ink">
              <span className="text-ink-muted">Role:</span>
              <select
                aria-label="Active officer role"
                value={activeRole}
                onChange={(e) => setActiveRole(e.target.value as StaffRole)}
                className="rounded bg-transparent text-xs font-bold text-brand"
              >
                <option value="sales_officer">Sales Officer</option>
                <option value="bm">Branch Manager</option>
              </select>
            </label>

            <button
              type="button"
              onClick={() => setOfflineMode(!isOffline)}
              aria-label={isOffline ? "Switch back online" : "Simulate offline mode"}
              className={cn(
                "inline-flex h-8 items-center gap-1 rounded-lg border px-2 text-xs font-semibold transition-colors",
                isOffline
                  ? "border-amber-300 bg-warning-tint text-warning"
                  : "border-border bg-surface text-ink-muted hover:bg-surface-subtle"
              )}
            >
              {isOffline ? <WifiOff className="h-3.5 w-3.5" /> : <Wifi className="h-3.5 w-3.5 text-success" />}
              <span>{isOffline ? "Offline" : "Online"}</span>
            </button>

            {activeApp ? (
              <label className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-subtle px-2 py-1 text-xs font-medium text-ink">
                <FastForward className="h-3.5 w-3.5 text-brand" />
                <select
                  aria-label="Board stage jump"
                  value={activeApp.stage}
                  onChange={(e) =>
                    advanceStage(activeApp.id, e.target.value as LosStageId, {
                      boardOverride: true,
                    })
                  }
                  className="rounded bg-transparent text-xs font-semibold text-brand"
                >
                  {LOS_STAGE_ORDER.map((s) => (
                    <option key={s} value={s}>
                      {t.stages[s]}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}

            <LanguageSwitcher idPrefix="presenter" size="compact" />
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {resetToast ? t.brand.resetDone : t.brand.resetDemo}
            </button>
          </div>
        </div>

        {/* Mobile Device Frame on Desktop / Full-bleed Canvas on Mobile */}
        <div
          id="phone-viewport"
          className="relative flex min-h-dvh w-full flex-col bg-canvas md:h-[min(860px,calc(100dvh-96px))] md:min-h-0 md:w-[420px] md:overflow-hidden md:rounded-[34px] md:border-[8px] md:border-slate-900 md:shadow-[0_24px_64px_-12px_rgba(15,23,42,0.28)]"
        >
          <div className="hidden h-5 shrink-0 items-center justify-center bg-surface md:flex">
            <span className="h-1.5 w-16 rounded-full bg-slate-200" aria-hidden="true" />
          </div>

          <main
            id="main-content"
            className="relative flex flex-1 flex-col overflow-x-hidden scroll-pt-20 scroll-pb-24 md:overflow-y-auto"
          >
            {children}
          </main>
        </div>
      </div>
    </MotionConfig>
  );
}
