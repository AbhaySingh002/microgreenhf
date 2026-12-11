"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowLeft,
  BadgeIndianRupee,
  Calculator,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Copy,
  FileCheck2,
  FolderKanban,
  HelpCircle,
  LogOut,
  MapPinned,
  ReceiptIndianRupee,
  Trophy,
  X,
} from "lucide-react";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { MghfLogo } from "@/components/layout/MghfLogo";
import { useTranslation } from "@/i18n/LocaleProvider";
import { useLosStore } from "@/data/mockLosStore";

type QuickMenuDrawerProps = {
  open: boolean;
  onClose: () => void;
  onActionToast?: (message: string) => void;
};

/** Slide-over Quick Menu drawer matching reference_pages/02_quick_menu_drawer with Lucide icons. */
export function QuickMenuDrawer({ open, onClose, onActionToast }: QuickMenuDrawerProps) {
  const { t } = useTranslation();
  const { setAuthenticated } = useLosStore();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const items = [
    {
      icon: Calculator,
      tone: "bg-brand-tint text-brand",
      label: t.drawer.emiCalculator,
      sub: t.drawer.emiCalculatorSub,
      href: "/tools/emi-calculator",
    },
    {
      icon: FileCheck2,
      tone: "bg-success-tint text-success",
      label: t.drawer.applications,
      sub: t.drawer.applicationsSub,
      href: "/applications",
    },
    {
      icon: CheckCircle2,
      tone: "bg-danger-tint text-danger",
      label: t.drawer.checkPoints,
      sub: t.drawer.checkPointsSub,
      href: "/applications/555000100816/workspace?step=house_docs",
    },
    {
      icon: ReceiptIndianRupee,
      tone: "bg-warning-tint text-warning",
      label: t.drawer.receiptAuth,
      sub: t.drawer.receiptAuthSub,
      href: "/applications/555000100816",
    },
    {
      icon: BadgeIndianRupee,
      tone: "bg-warning-tint text-warning",
      label: t.drawer.cashMgmt,
      sub: t.drawer.cashMgmtSub,
      toast: `${t.drawer.cashMgmt}: ₹1,180 UPI · ₹1,180 Cash reconciled`,
    },
    {
      icon: FolderKanban,
      tone: "bg-brand-tint text-brand",
      label: t.drawer.packetMgmt,
      sub: t.drawer.packetMgmtSub,
      href: "/applications/555000100824/post-sanction",
    },
    {
      icon: Copy,
      tone: "bg-surface-subtle text-ink-muted",
      label: t.drawer.copyApp,
      sub: t.drawer.copyAppSub,
      href: "/leads/new",
    },
    {
      icon: Trophy,
      tone: "bg-brand-tint text-brand",
      label: t.drawer.leaderboard,
      sub: t.drawer.leaderboardSub,
      toast: "Jaipur HO Rank #2 · 8 Disbursals this quarter",
    },
    {
      icon: ClipboardList,
      tone: "bg-success-tint text-success",
      label: t.drawer.otcPdd,
      sub: t.drawer.otcPddSub,
      href: "/applications/555000100824/post-sanction",
    },
    {
      icon: MapPinned,
      tone: "bg-brand-tint text-brand",
      label: t.drawer.routeMgmt,
      sub: t.drawer.routeMgmtSub,
      toast: "Today's beat: Ajmer Rd → Shyam Nagar → Sanganer Gate (3 shops)",
    },
    {
      icon: HelpCircle,
      tone: "bg-surface-subtle text-ink-muted",
      label: t.drawer.helpCenter,
      sub: t.drawer.helpCenterSub,
      href: "/applications/555000100824/kfs-sanction",
    },
  ];

  return (
    <AnimatePresence>
      {open ? (
        <div className="fixed inset-0 z-50 flex md:absolute">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            aria-hidden="true"
          />

          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Quick Menu"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            className="relative z-10 flex h-full w-[86%] max-w-[340px] flex-col bg-surface shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <button
                type="button"
                onClick={onClose}
                aria-label={t.common.back}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-ink hover:bg-surface-subtle"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <MghfLogo />
              <button
                type="button"
                onClick={onClose}
                aria-label={t.common.close}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border-b border-border bg-surface-subtle/60 px-4 py-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-ink-muted">{t.dashboard.officerRole}</p>
                  <p className="text-base font-bold text-ink">{t.drawer.greeting}</p>
                </div>
                <Link
                  href="/login"
                  onClick={onClose}
                  className="rounded-lg border border-brand px-3 py-1.5 text-xs font-semibold text-brand hover:bg-brand-tint"
                >
                  {t.common.viewProfile}
                </Link>
              </div>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs font-medium text-ink-muted">{t.common.language}</span>
                <LanguageSwitcher idPrefix="drawer" size="compact" />
              </div>
            </div>

            <nav className="flex-1 overflow-y-auto overscroll-contain px-2 py-2">
              {items.map((item) => {
                const Icon = item.icon;
                const rowClass =
                  "flex min-h-[54px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-surface-subtle active:scale-[0.99]";

                if (item.href) {
                  return (
                    <Link
                      key={item.label}
                      href={item.href}
                      onClick={onClose}
                      className={rowClass}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.tone}`}
                      >
                        <Icon className="h-4.5 w-4.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">
                          {item.label}
                        </span>
                        <span className="block truncate text-xs text-ink-muted">{item.sub}</span>
                      </span>
                      <ChevronRight className="h-4 w-4 shrink-0 text-ink-subtle" />
                    </Link>
                  );
                }

                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => {
                      onClose();
                      if (item.toast && onActionToast) onActionToast(item.toast);
                    }}
                    className={rowClass}
                  >
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${item.tone}`}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {item.label}
                      </span>
                      <span className="block truncate text-xs text-ink-muted">{item.sub}</span>
                    </span>
                    <ChevronRight className="h-4 w-4 shrink-0 text-ink-subtle" />
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-border p-3">
              <Link
                href="/login"
                onClick={() => {
                  setAuthenticated(false);
                  onClose();
                }}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-danger/25 bg-danger-tint px-4 text-sm font-semibold text-danger transition-colors hover:bg-red-100"
              >
                <LogOut className="h-4 w-4" />
                {t.drawer.logOut}
              </Link>
            </div>
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>
  );
}
