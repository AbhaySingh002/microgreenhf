"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, Home, Menu, ShieldCheck } from "lucide-react";
import { MghfLogo } from "@/components/layout/MghfLogo";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { useTranslation } from "@/i18n/LocaleProvider";

type AppHeaderProps = {
  onOpenDrawer?: () => void;
  backHref?: string;
  title?: string;
  subtitle?: string;
  quickCibilScore?: number;
  showHomeShortcut?: boolean;
  showLanguage?: boolean;
};

/** Consistent 56px mobile app header with accessible >=44px touch targets. */
export function AppHeader({
  onOpenDrawer,
  backHref,
  title,
  subtitle,
  quickCibilScore,
  showHomeShortcut = true,
  showLanguage = true,
}: AppHeaderProps) {
  const router = useRouter();
  const { t } = useTranslation();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-xs">
      <div className="flex h-14 items-center justify-between gap-2 px-3">
        <div className="flex min-w-0 items-center gap-1.5">
          {backHref ? (
            <button
              type="button"
              onClick={() => router.push(backHref)}
              aria-label={t.common.back}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink transition-colors hover:bg-surface-subtle active:scale-95"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
          ) : onOpenDrawer ? (
            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label="Open menu"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-ink transition-colors hover:bg-surface-subtle active:scale-95"
            >
              <Menu className="h-5 w-5" />
            </button>
          ) : null}

          {title ? (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-ink tabular-nums">
                  {title}
                </span>
                {quickCibilScore !== undefined ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-brand-tint px-2 py-0.5 text-[11px] font-semibold text-brand tabular-nums">
                    <ShieldCheck className="h-3 w-3" />
                    {quickCibilScore > 0 ? `CIBIL ${quickCibilScore}` : t.common.quickCibil}
                  </span>
                ) : null}
              </div>
              {subtitle ? (
                <p className="truncate text-[11px] text-ink-muted">{subtitle}</p>
              ) : null}
            </div>
          ) : (
            <Link href="/" className="flex items-center py-1">
              <MghfLogo />
            </Link>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {showLanguage ? <LanguageSwitcher idPrefix="hdr" size="compact" /> : null}
          {showHomeShortcut && title ? (
            <Link
              href="/"
              aria-label="Home Dashboard"
              className="flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
            >
              <Home className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href="/applications"
              aria-label="Notifications"
              className="relative flex h-11 w-11 items-center justify-center rounded-lg text-ink-muted transition-colors hover:bg-surface-subtle hover:text-ink"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-2.5 right-2.5 h-2 w-2 rounded-full bg-warning ring-2 ring-surface" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
