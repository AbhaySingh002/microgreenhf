"use client";

import { useState } from "react";
import { CheckCircle2, CreditCard, Sparkles } from "lucide-react";
import { useTranslation } from "@/i18n/LocaleProvider";
import { PAN_REGEX } from "@/lib/formatters";
import { cn } from "@/lib/cn";
import type { KycState } from "@/types/los";

type PanVerifyFlowProps = {
  applicantName: string;
  initialKyc: KycState;
  onComplete: (patch: Partial<KycState>) => void;
};

/** Step 3 of Guided KYC Wizard: Live PAN regex verification + PAN Details form. */
export function PanVerifyFlow({
  applicantName,
  initialKyc,
  onComplete,
}: PanVerifyFlowProps) {
  const { t } = useTranslation();

  const [pan, setPan] = useState(initialKyc.panNumber ?? "");
  const [panError, setPanError] = useState("");
  const [verified, setVerified] = useState(initialKyc.panVerified);
  const [verifying, setVerifying] = useState(false);

  const [fullName, setFullName] = useState(initialKyc.panFullName ?? applicantName);
  const [dob, setDob] = useState(initialKyc.dob ?? "2004-03-21");
  const [gender, setGender] = useState<"MALE" | "FEMALE" | "OTHER">(
    initialKyc.gender ?? "MALE"
  );
  const [fatherSpouseName, setFatherSpouseName] = useState(
    initialKyc.fatherSpouseName ?? "Manish Sharma"
  );
  const [relationType, setRelationType] = useState<"Father" | "Mother" | "Spouse">(
    initialKyc.relationType ?? "Father"
  );

  const handleVerifyPan = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = pan.trim().toUpperCase();
    if (!PAN_REGEX.test(formatted)) {
      setPanError(t.kyc.panErr);
      return;
    }
    setPanError("");
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      setPan(formatted);
      setVerified(true);
    }, 450);
  };

  const handleSaveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    onComplete({
      panVerified: true,
      panNumber: pan.trim().toUpperCase(),
      panFullName: fullName.trim(),
      dob,
      gender,
      fatherSpouseName: fatherSpouseName.trim(),
      relationType,
      panDocUploaded: true,
      status: "completed",
    });
  };

  return (
    <div className="space-y-4">
      {!verified ? (
        <form onSubmit={handleVerifyPan} className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="pan-input" className="text-xs font-semibold text-ink">
              {t.kyc.step3Title}
            </label>
            <button
              type="button"
              onClick={() => {
                setPan("PWXPS8339J");
                setPanError("");
              }}
              className="inline-flex items-center gap-1 rounded-lg bg-brand-tint px-2.5 py-1 text-[11px] font-semibold text-brand"
            >
              <Sparkles className="h-3 w-3" />
              PWXPS8339J
            </button>
          </div>

          <div className="relative">
            <CreditCard className="pointer-events-none absolute top-3.5 left-3 h-4 w-4 text-ink-subtle" />
            <input
              id="pan-input"
              type="text"
              maxLength={10}
              value={pan}
              onChange={(e) => {
                setPan(e.target.value.toUpperCase());
                if (panError) setPanError("");
              }}
              placeholder={t.kyc.panPlaceholder}
              className={cn(
                "min-h-[46px] w-full rounded-xl border bg-surface pr-3 pl-9 font-mono text-base font-bold uppercase tracking-wider text-ink",
                panError ? "border-danger" : "border-border-strong focus:border-brand"
              )}
            />
          </div>
          {panError ? <p className="text-xs font-medium text-danger">{panError}</p> : null}

          <button
            type="submit"
            disabled={verifying}
            className="min-h-[46px] w-full rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-strong disabled:opacity-50"
          >
            {verifying ? t.common.loading : t.common.save}
          </button>
        </form>
      ) : (
        <form onSubmit={handleSaveDetails} className="space-y-3">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-success-tint px-3 py-2 text-xs font-semibold text-success">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              {t.kyc.panSuccess}: <span className="font-mono">{pan}</span>
            </span>
          </div>

          <p className="text-xs font-bold text-ink">{t.kyc.panDetailsTitle}</p>

          <div>
            <label className="mb-1 block text-xs font-medium text-ink">{t.kyc.fullName}</label>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">{t.kyc.dob}</label>
              <input
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-strong px-2.5 text-sm text-ink"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-ink">{t.kyc.gender}</label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "MALE" | "FEMALE" | "OTHER")}
                className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface px-2.5 text-sm text-ink"
              >
                <option value="MALE">MALE</option>
                <option value="FEMALE">FEMALE</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2.5">
            <div className="col-span-3">
              <label className="mb-1 block text-xs font-medium text-ink">
                {t.kyc.fatherSpouse}
              </label>
              <input
                type="text"
                value={fatherSpouseName}
                onChange={(e) => setFatherSpouseName(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium text-ink">
                {t.kyc.relationType}
              </label>
              <select
                value={relationType}
                onChange={(e) =>
                  setRelationType(e.target.value as "Father" | "Mother" | "Spouse")
                }
                className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface px-2.5 text-sm text-ink"
              >
                <option value="Father">Father</option>
                <option value="Mother">Mother</option>
                <option value="Spouse">Spouse</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="min-h-[46px] w-full rounded-xl bg-success px-4 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            {t.kyc.exitKyc}
          </button>
        </form>
      )}
    </div>
  );
}
