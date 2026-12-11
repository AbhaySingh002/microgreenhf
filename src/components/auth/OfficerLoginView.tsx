"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Eye, EyeOff, Fingerprint, Lock, Mail, ShieldCheck } from "lucide-react";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { MghfLogo } from "@/components/layout/MghfLogo";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";

export function OfficerLoginView() {
  const router = useRouter();
  const { t } = useTranslation();
  const { setAuthenticated } = useLosStore();
  const [username, setUsername] = useState("sales.officer1001@mghf.in");
  const [password, setPassword] = useState("••••••••");
  const [showPassword, setShowPassword] = useState(false);
  const [loadingMode, setLoadingMode] = useState<"credentials" | "biometric" | null>(null);

  const handleLogin = (mode: "credentials" | "biometric") => {
    setLoadingMode(mode);
    setAuthenticated(true);
    setTimeout(() => {
      router.push("/");
    }, 350);
  };

  const stats = [
    t.login.statRating,
    t.login.statLenders,
    t.login.statAum,
    t.login.statSegment,
  ];

  return (
    <div className="flex min-h-full flex-col bg-canvas">
      {/* Top Hero Header */}
      <div className="bg-gradient-to-br from-[#0F3D8A] to-[#1D4ED8] px-5 pt-5 pb-7 text-white">
        <div className="flex items-center justify-between gap-2">
          <MghfLogo inverse />
          <LanguageSwitcher idPrefix="login" size="compact" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5"
        >
          <h1 className="text-xl leading-snug font-bold tracking-tight">
            {t.login.headline}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-blue-100">
            {t.login.subheadline}
          </p>
        </motion.div>

        <div className="mt-4 grid grid-cols-2 gap-2">
          {stats.map((stat) => (
            <div
              key={stat}
              className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-2 text-[11px] font-semibold text-white"
            >
              {stat}
            </div>
          ))}
        </div>
      </div>

      {/* Sign In Card */}
      <div className="-mt-4 flex-1 rounded-t-3xl bg-canvas px-4 pt-5 pb-8">
        <div className="rounded-2xl border border-border bg-surface p-5 shadow-xs">
          <h2 className="text-lg font-bold text-ink">{t.login.title}</h2>
          <p className="mt-0.5 text-xs text-ink-muted">{t.login.subtitle}</p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleLogin("credentials");
            }}
            className="mt-4 space-y-3.5"
          >
            <div>
              <label htmlFor="officer-id" className="mb-1 block text-xs font-semibold text-ink">
                {t.login.usernameLabel}
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-ink-subtle" />
                <input
                  id="officer-id"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface pr-3 pl-9 text-sm text-ink focus:border-brand"
                />
              </div>
            </div>

            <div>
              <label htmlFor="officer-pass" className="mb-1 block text-xs font-semibold text-ink">
                {t.login.passwordLabel}
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-ink-subtle" />
                <input
                  id="officer-pass"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface pr-11 pl-9 text-sm text-ink focus:border-brand"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1 right-1 flex h-9 w-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-subtle"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loadingMode !== null}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-all hover:bg-brand-strong active:scale-[0.985] disabled:opacity-60"
            >
              {loadingMode === "credentials" ? t.common.loading : t.login.signInBtn}
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[11px] font-medium text-ink-subtle">
            <span className="h-px flex-1 bg-border" />
            <span>OR</span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <button
            type="button"
            disabled={loadingMode !== null}
            onClick={() => handleLogin("biometric")}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-brand/30 bg-brand-tint px-4 text-sm font-semibold text-brand transition-all hover:bg-blue-100 active:scale-[0.985] disabled:opacity-60"
          >
            <Fingerprint className="h-5 w-5" />
            {loadingMode === "biometric" ? t.common.loading : t.login.biometricBtn}
          </button>

          <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-medium text-success">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{t.login.ssoNote}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
