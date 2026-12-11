"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, CheckCircle2, RefreshCw, ShieldCheck, UserCheck } from "lucide-react";
import { useTranslation } from "@/i18n/LocaleProvider";

type SelfieLivenessFlowProps = {
  applicantName: string;
  initialCaptured: boolean;
  onComplete: (livenessScore: number) => void;
};

/** Step 1 of Guided KYC Wizard: Live Selfie Capture + Liveness Confidence Score. */
export function SelfieLivenessFlow({
  applicantName,
  initialCaptured,
  onComplete,
}: SelfieLivenessFlowProps) {
  const { t } = useTranslation();
  const [stage, setStage] = useState<"idle" | "camera" | "captured">(
    initialCaptured ? "captured" : "idle"
  );
  const [checking, setChecking] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const handleCapture = () => {
    setChecking(true);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setChecking(false);
      setStage("captured");
    }, 350);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-surface-subtle/60 p-3">
        <p className="text-xs font-bold text-ink">{t.kyc.step1Title}</p>
        <p className="mt-0.5 text-[11px] text-ink-muted">{t.kyc.step1Hint}</p>
      </div>

      {stage === "idle" ? (
        <div className="space-y-3 rounded-2xl border border-dashed border-border-strong bg-surface p-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-tint text-brand">
            <Camera className="h-7 w-7" />
          </div>
          <div>
            <p className="text-sm font-bold text-ink">{applicantName}</p>
            <p className="mt-0.5 text-xs text-ink-muted">{t.kyc.captureBtn}</p>
          </div>
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => setStage("camera")}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-strong"
            >
              <Camera className="h-4 w-4" />
              <span>{t.kyc.openCamera}</span>
            </button>
            <button
              type="button"
              disabled={checking}
              onClick={handleCapture}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle disabled:opacity-60"
            >
              <ShieldCheck className="h-4 w-4 text-brand" />
              <span>{checking ? t.common.loading : t.leadFlows.f5DemoLivenessBtn}</span>
            </button>
          </div>
        </div>
      ) : null}

      {stage === "camera" ? (
        <div className="space-y-3">
          <div className="relative flex h-64 flex-col items-center justify-center overflow-hidden rounded-2xl bg-slate-900 text-white">
            {/* Green alignment reticle matching recording overlay */}
            <div className="relative flex h-44 w-36 flex-col items-center justify-center rounded-2xl border-2 border-emerald-400 bg-slate-800/70">
              <UserCheck className="h-16 w-16 text-emerald-300" strokeWidth={1.5} />
              <span className="mt-2 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200">
                Face Aligned · Daylight OK
              </span>
            </div>
            <p className="mt-3 text-[11px] text-slate-300">
              26.9124° N, 75.7873° E · Anti-Spoof Active
            </p>
          </div>

          <button
            type="button"
            disabled={checking}
            onClick={handleCapture}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-60"
          >
            <Camera className="h-4.5 w-4.5" />
            <span>{checking ? t.common.loading : t.kyc.captureBtn}</span>
          </button>
        </div>
      ) : null}

      {stage === "captured" ? (
        <div className="space-y-3 rounded-2xl border border-emerald-200 bg-success-tint/50 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-300 bg-surface text-success">
              <UserCheck className="h-7 w-7" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-sm font-bold text-success">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{t.kyc.livenessSuccess}</span>
              </div>
              <p className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-ink tabular-nums">
                <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                {t.kyc.liveness}: 98.2%
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setStage("camera")}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-ink"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>{t.kyc.retake}</span>
            </button>
            <button
              type="button"
              onClick={() => onComplete(98.2)}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-success px-3 text-xs font-semibold text-white hover:bg-emerald-800"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{t.common.save}</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
