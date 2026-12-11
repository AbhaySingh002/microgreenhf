"use client";

import { useMemo, useState } from "react";
import {
  Building2,
  Car,
  Check,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  IdCard,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import { kycGateway, type ConsentApplicantContext } from "@/lib/kycGateway";
import type { DigiLockerDocType, DigiLockerIssuedDoc } from "@/types/los";

export type DigiLockerPullCompletePayload = {
  pulledDocs: DigiLockerIssuedDoc[];
  ckycId: string;
  aadhaarMasked: string;
  faceMatchScore: number;
  webhookEventId: string;
};

type DigiLockerDocumentPickerProps = {
  mode: "officer" | "borrower";
  applicantContext: ConsentApplicantContext;
  initialPulledDocs?: DigiLockerIssuedDoc[];
  skipAuthorize?: boolean;
  onComplete: (payload: DigiLockerPullCompletePayload) => void;
};

function getDocIcon(docType: DigiLockerDocType) {
  switch (docType) {
    case "aadhaar":
      return IdCard;
    case "pan":
      return CreditCard;
    case "udyam":
      return Building2;
    case "driving_license":
      return ShieldCheck;
    case "vehicle_rc":
      return Car;
    case "ration_card":
      return Users;
  }
}

export function DigiLockerDocumentPicker({
  mode,
  applicantContext,
  initialPulledDocs,
  skipAuthorize = false,
  onComplete,
}: DigiLockerDocumentPickerProps) {
  const { t } = useTranslation();
  const catalog = useMemo(
    () => kycGateway.discoverDigiLockerCatalog(applicantContext),
    [applicantContext]
  );

  const hasExisting = Boolean(initialPulledDocs && initialPulledDocs.length > 0);

  const [phase, setPhase] = useState<"authorize" | "select" | "pulling" | "reviewed">(
    hasExisting ? "reviewed" : skipAuthorize ? "select" : "authorize"
  );
  const [selectedTypes, setSelectedTypes] = useState<DigiLockerDocType[]>(() => {
    if (initialPulledDocs && initialPulledDocs.length > 0) {
      return initialPulledDocs.map((d) => d.docType);
    }
    return catalog.map((c) => c.docType);
  });
  const [pullResult, setPullResult] = useState<DigiLockerPullCompletePayload | null>(() => {
    if (!initialPulledDocs || initialPulledDocs.length === 0) return null;
    const base = kycGateway.pullDigiLockerDocuments(
      initialPulledDocs.map((d) => d.docType),
      applicantContext
    );
    return { ...base, pulledDocs: initialPulledDocs };
  });

  const allSelected = selectedTypes.length === catalog.length;

  const toggleDoc = (docType: DigiLockerDocType) => {
    setSelectedTypes((prev) =>
      prev.includes(docType) ? prev.filter((item) => item !== docType) : [...prev, docType]
    );
  };

  const handleToggleAll = () => {
    if (allSelected) {
      // Keep mandatory core docs so user cannot submit empty KYC accidentally
      setSelectedTypes(["aadhaar", "pan"]);
    } else {
      setSelectedTypes(catalog.map((c) => c.docType));
    }
  };

  const handlePullSelected = () => {
    if (selectedTypes.length === 0) return;
    setPhase("pulling");
    window.setTimeout(() => {
      const next = kycGateway.pullDigiLockerDocuments(selectedTypes, applicantContext);
      setPullResult(next);
      setPhase("reviewed");
    }, 650);
  };

  return (
    <div className="space-y-3">
      {/* Trust Header (Strict Cobalt/Emerald Government-Grade Aesthetic) */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-brand/25 bg-brand-tint/45 px-3.5 py-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
            <ShieldCheck className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-ink">{t.twoWayConsent.pickerTitle}</p>
            <p className="truncate text-[11px] text-ink-muted">{t.twoWayConsent.gatewayLabel}</p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-surface px-2.5 py-1 text-[10px] font-bold text-brand border border-brand/20">
          <Lock className="h-3 w-3" />
          OAuth 2.0
        </span>
      </div>

      {/* Phase 1: Authorize DigiLocker Session */}
      {phase === "authorize" ? (
        <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div>
            <h4 className="text-sm font-bold text-ink">{t.twoWayConsent.authorizeTitle}</h4>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">
              {t.twoWayConsent.authorizeDesc}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-surface-subtle p-3 space-y-1">
            <p className="text-[11px] font-semibold text-ink-muted">{t.kyc.digiMobile}</p>
            <p className="font-mono text-sm font-bold text-ink tabular-nums">
              +91 {applicantContext.phone} · {applicantContext.customerName}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setPhase("select")}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark"
          >
            <ShieldCheck className="h-4.5 w-4.5" />
            <span>{t.twoWayConsent.authorizeBtn}</span>
          </button>
        </div>
      ) : null}

      {/* Phase 2: Select Issued Documents */}
      {phase === "select" ? (
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <p className="text-xs font-bold text-ink">
              {t.twoWayConsent.selectDocsHint} ({selectedTypes.length}/{catalog.length})
            </p>
            <button
              type="button"
              onClick={handleToggleAll}
              className="min-h-[32px] rounded-lg border border-border bg-surface px-2.5 text-[11px] font-semibold text-brand hover:bg-brand-tint/35"
            >
              {allSelected ? t.twoWayConsent.deselectAll : t.twoWayConsent.selectAll}
            </button>
          </div>

          <div className="space-y-2">
            {catalog.map((item) => {
              const Icon = getDocIcon(item.docType);
              const checked = selectedTypes.includes(item.docType);
              return (
                <button
                  key={item.docType}
                  type="button"
                  onClick={() => toggleDoc(item.docType)}
                  className={cn(
                    "flex min-h-[56px] w-full items-start gap-3 rounded-2xl border p-3 text-left transition-colors",
                    checked
                      ? "border-brand bg-brand-tint/25"
                      : "border-border bg-surface hover:bg-surface-subtle"
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border",
                      checked
                        ? "border-brand bg-brand text-white"
                        : "border-border-strong bg-surface"
                    )}
                  >
                    {checked ? <Check className="h-3.5 w-3.5" /> : null}
                  </span>

                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-subtle text-brand border border-border">
                    <Icon className="h-4.5 w-4.5" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-ink">{item.title}</span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-bold",
                          item.requiredForLoan
                            ? "bg-brand-tint text-brand"
                            : "bg-surface-subtle text-ink-muted"
                        )}
                      >
                        {item.requiredForLoan
                          ? t.twoWayConsent.requiredDoc
                          : t.twoWayConsent.optionalDoc}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-ink-muted">{item.issuer}</p>
                    <p className="mt-1 font-mono text-[11px] font-semibold text-ink tabular-nums">
                      {item.sampleNumber}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={selectedTypes.length === 0}
            onClick={handlePullSelected}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark disabled:opacity-50"
          >
            <FileCheck2 className="h-4.5 w-4.5" />
            <span>
              {t.twoWayConsent.pullDocsBtn} ({selectedTypes.length})
            </span>
          </button>
        </div>
      ) : null}

      {/* Phase 3: Pulling Animation */}
      {phase === "pulling" ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-brand/25 bg-surface px-4 py-8 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-tint text-brand">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
          <div>
            <p className="text-sm font-bold text-ink">{t.twoWayConsent.pullingDocs}</p>
            <p className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums">
              Signzy OAuth · {selectedTypes.length} issued documents
            </p>
          </div>
        </div>
      ) : null}

      {/* Phase 4: Pulled Structured Review + Final Submit */}
      {phase === "reviewed" && pullResult ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-success/30 bg-success-tint px-3.5 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-success" />
              <p className="truncate text-xs font-bold text-success">
                {pullResult.pulledDocs.length} {t.twoWayConsent.pulledCountLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPhase("select")}
              className="inline-flex min-h-[32px] shrink-0 items-center gap-1 rounded-lg bg-surface px-2.5 text-[11px] font-semibold text-brand border border-border hover:bg-brand-tint/30"
            >
              <RefreshCw className="h-3 w-3" />
              <span>{t.twoWayConsent.addMoreDocs}</span>
            </button>
          </div>

          <div className="space-y-2">
            {pullResult.pulledDocs.map((doc) => {
              const Icon = getDocIcon(doc.docType);
              return (
                <div
                  key={doc.docType}
                  className="rounded-2xl border border-border bg-surface p-3 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-success-tint text-success">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-ink">{doc.title}</p>
                        <p className="truncate font-mono text-[11px] text-ink-muted tabular-nums">
                          {doc.docNumberMasked} · SHA256 {doc.sha256Prefix}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-success-tint px-2 py-0.5 text-[10px] font-bold text-success">
                      {t.twoWayConsent.pulledBadge}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-1.5 rounded-xl bg-surface-subtle p-2.5 text-[11px]">
                    {Object.entries(doc.fields).map(([k, v]) => (
                      <div key={k} className="min-w-0">
                        <span className="block text-[10px] text-ink-muted">{k}</span>
                        <span className="block truncate font-semibold text-ink">{v}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onComplete(pullResult)}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-success px-4 text-sm font-semibold text-white shadow-sm hover:opacity-95"
          >
            <CheckCircle2 className="h-4.5 w-4.5" />
            <span>
              {mode === "borrower"
                ? t.twoWayConsent.submitDocsBorrower
                : t.twoWayConsent.submitDocsOfficer}{" "}
              ({pullResult.pulledDocs.length})
            </span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
