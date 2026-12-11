"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  CreditCard,
  MapPin,
  Play,
  Send,
  ShieldCheck,
} from "lucide-react";
import { MobileOtpConsentSheet } from "@/components/lead/MobileOtpConsentSheet";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ModalDialog } from "@/components/ui/ModalDialog";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import type { Application } from "@/types/los";

const SelfieLivenessFlow = dynamic(
  () => import("@/components/kyc/SelfieLivenessFlow").then((m) => m.SelfieLivenessFlow),
  { ssr: false }
);
const DigiLockerWizard = dynamic(
  () => import("@/components/kyc/DigiLockerWizard").then((m) => m.DigiLockerWizard),
  { ssr: false }
);
const PanVerifyFlow = dynamic(
  () => import("@/components/kyc/PanVerifyFlow").then((m) => m.PanVerifyFlow),
  { ssr: false }
);

type KycSheetKind = null | "selfie" | "digilocker" | "pan" | "consent";

/**
 * Focused, zero-redundancy KYC overview:
 * - Already-captured items (from Lead Creation or earlier steps) render as clear verified blocks.
 * - Tapping any block opens ONLY that block (Photo opens Photo, never jumps to DigiLocker).
 * - Smart top CTA jumps directly to the first missing item.
 */
export function KycOverviewTab({ app }: { app: Application }) {
  const { locale, t } = useTranslation();
  const { updateKyc, updateApplication, completeDigiLockerPull, getLeadById } = useLosStore();
  const { kyc } = app;
  const linkedLead = getLeadById(app.leadId);

  const [activeSheet, setActiveSheet] = useState<KycSheetKind>(null);
  const [verifyModalOpen, setVerifyModalOpen] = useState(false);
  const [verifyMode, setVerifyMode] = useState<"api" | "manual">("api");
  const [remarks, setRemarks] = useState("Approved — Aadhaar, PAN & shopkeeper face match verified");
  const [gpsLocked, setGpsLocked] = useState(Boolean(kyc.gpsCaptured));

  const consentDone = Boolean(
    linkedLead?.consents.ckycDigiLocker && linkedLead?.consents.bureauPull
  );
  const allProofsCaptured =
    kyc.profilePhotoCaptured && kyc.digiLockerDone && kyc.panVerified;

  // Pick the first genuinely missing item instead of always forcing Selfie -> DigiLocker
  const nextMissingSheet: KycSheetKind = !consentDone
    ? "consent"
    : !kyc.profilePhotoCaptured
      ? "selfie"
      : !kyc.digiLockerDone
        ? "digilocker"
        : !kyc.panVerified
          ? "pan"
          : null;

  const statusVariant =
    kyc.status === "verified" || kyc.status === "completed" || allProofsCaptured
      ? "success"
      : kyc.status === "in_progress"
        ? "warning"
        : "neutral";

  const statusText =
    kyc.status === "verified"
      ? t.kyc.verified
      : kyc.status === "completed" || allProofsCaptured
        ? t.kyc.completed
        : kyc.status === "in_progress"
          ? t.kyc.inProgress
          : t.kyc.notInitiated;

  const handleApproveKyc = () => {
    setGpsLocked(true);
    updateKyc(app.id, (prev) => ({
      ...prev,
      status: "verified",
      verifiedMode: verifyMode,
      verifiedRemarks: remarks,
      gpsCaptured: true,
    }));
    updateApplication(app.id, (prev) => ({
      ...prev,
      documents: prev.documents.map((doc) =>
        doc.bucket === "kyc"
          ? { ...doc, status: "verified", fileName: doc.fileName ?? "verified_kyc.pdf" }
          : doc
      ),
    }));
    setVerifyModalOpen(false);
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-ink">{t.kyc.title}</h2>
        {nextMissingSheet ? (
          <button
            type="button"
            onClick={() => setActiveSheet(nextMissingSheet)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-strong"
          >
            <Play className="h-3.5 w-3.5" />
            <span>{t.kyc.startResume}</span>
          </button>
        ) : kyc.status !== "verified" ? (
          <button
            type="button"
            onClick={() => setVerifyModalOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-success px-3 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{t.kyc.verifyNow}</span>
          </button>
        ) : null}
      </div>

      {/* Main Applicant KYC Card */}
      <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-base font-bold text-ink">{app.applicantName}</p>
            <p className="text-xs text-ink-muted">Applicant · Individual</p>
          </div>
          <StatusChip variant={statusVariant} label={statusText} />
        </div>

        {/* Compact Biometric & CKYC Indicators */}
        <div className="mt-3 grid grid-cols-3 gap-2 border-t border-border pt-3 text-center">
          <div className="rounded-xl bg-surface-subtle/70 px-2 py-2">
            <span className="block text-[10px] text-ink-subtle">{t.kyc.faceMatch}</span>
            <span className="mt-0.5 block font-mono text-xs font-bold text-brand tabular-nums">
              {kyc.faceMatchScore > 0 ? `${kyc.faceMatchScore.toFixed(1)}%` : "—"}
            </span>
          </div>
          <div className="rounded-xl bg-surface-subtle/70 px-2 py-2">
            <span className="block text-[10px] text-ink-subtle">{t.kyc.liveness}</span>
            <span className="mt-0.5 block font-mono text-xs font-bold text-ink tabular-nums">
              {kyc.livenessScore > 0 ? `${kyc.livenessScore.toFixed(1)}%` : "—"}
            </span>
          </div>
          <div className="rounded-xl bg-surface-subtle/70 px-2 py-2">
            <span className="block text-[10px] text-ink-subtle">{t.kyc.riskCategory}</span>
            <span className="mt-0.5 block text-xs font-bold text-success">
              {kyc.riskCategory}
            </span>
          </div>
        </div>

        {/* Focused Verification Blocks — each opens ONLY its own flow */}
        <div className="mt-3.5 space-y-2 border-t border-border pt-3">
          {/* 1. Customer Consent — compact verified badge if already captured at lead creation */}
          {consentDone ? (
            <div className="flex min-h-[44px] items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-success-tint/40 px-3 py-2 text-xs">
              <div className="flex min-w-0 items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                <div className="min-w-0">
                  <p className="font-semibold text-ink">{t.otpConsent.title}</p>
                  <p className="truncate text-[11px] text-success">
                    {t.common.verified}
                    {linkedLead?.consents.capturedAt
                      ? ` · ${linkedLead.consents.capturedAt}`
                      : ""}
                  </p>
                </div>
              </div>
              <StatusChip variant="success" label={t.common.verified} />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setActiveSheet("consent")}
              className="flex min-h-[46px] w-full items-center justify-between rounded-xl border border-brand/30 bg-brand-tint/35 px-3 text-left text-xs hover:bg-brand-tint/55"
            >
              <div className="min-w-0 pr-2">
                <span className="font-bold text-ink">{t.otpConsent.title}</span>
                <p className="truncate text-[11px] text-ink-muted">
                  {t.twoWayConsent.way1Title} / {t.twoWayConsent.way2Title}
                </p>
              </div>
              <Send className="h-4 w-4 shrink-0 text-brand" />
            </button>
          )}

          {/* 2. Photo / Live Selfie Block — opens ONLY Photo Capture */}
          <div
            className={cn(
              "flex min-h-[50px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs",
              kyc.profilePhotoCaptured
                ? "border-emerald-200 bg-success-tint/40"
                : "border-border bg-surface-subtle/60"
            )}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {kyc.profilePhotoCaptured ? (
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-success" />
              ) : (
                <Camera className="h-4.5 w-4.5 shrink-0 text-warning" />
              )}
              <div className="min-w-0">
                <p className="font-semibold text-ink">{t.kyc.step1Title}</p>
                <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                  {kyc.profilePhotoCaptured
                    ? `${t.kyc.liveness}: ${kyc.livenessScore.toFixed(1)}% · ${t.common.verified}`
                    : t.common.pending}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveSheet("selfie")}
              className={cn(
                "min-h-[34px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold",
                kyc.profilePhotoCaptured
                  ? "border border-border bg-surface text-ink-muted hover:text-ink"
                  : "bg-brand text-white hover:bg-brand-strong"
              )}
            >
              {kyc.profilePhotoCaptured ? t.kyc.retake : t.kyc.captureBtn}
            </button>
          </div>

          {/* 3. Aadhaar / DigiLocker Block — opens ONLY DigiLocker */}
          <div
            className={cn(
              "flex min-h-[50px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs",
              kyc.digiLockerDone
                ? "border-emerald-200 bg-success-tint/40"
                : "border-border bg-surface-subtle/60"
            )}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {kyc.digiLockerDone ? (
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-success" />
              ) : (
                <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-warning" />
              )}
              <div className="min-w-0">
                <p className="font-semibold text-ink">{t.kyc.aadhaarLabel}</p>
                <p className="truncate font-mono text-[11px] text-ink-muted tabular-nums">
                  {kyc.digiLockerDone
                    ? `${kyc.aadhaarMasked ?? "XXXX XXXX 4912"}${
                        kyc.ckycId ? ` · CKYC ${kyc.ckycId.slice(-6)}` : ""
                      }`
                    : t.kyc.step2Title}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveSheet("digilocker")}
              className={cn(
                "min-h-[34px] shrink-0 rounded-lg px-2.5 text-[11px] font-semibold",
                kyc.digiLockerDone
                  ? "border border-border bg-surface text-ink-muted hover:text-ink"
                  : "bg-brand text-white hover:bg-brand-strong"
              )}
            >
              {kyc.digiLockerDone ? t.twoWayConsent.addMoreDocs : t.kyc.step2Title}
            </button>
          </div>

          {/* 4. PAN Block — opens ONLY PAN Verification */}
          <div
            className={cn(
              "flex min-h-[50px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs",
              kyc.panVerified
                ? "border-emerald-200 bg-success-tint/40"
                : "border-border bg-surface-subtle/60"
            )}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {kyc.panVerified ? (
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-success" />
              ) : (
                <CreditCard className="h-4.5 w-4.5 shrink-0 text-warning" />
              )}
              <div className="min-w-0">
                <p className="font-semibold text-ink">{t.kyc.panLabel}</p>
                <p className="truncate font-mono text-[11px] text-ink-muted">
                  {kyc.panVerified
                    ? `${kyc.panNumber ?? "Verified"}${
                        kyc.panFullName ? ` · ${kyc.panFullName}` : ""
                      }`
                    : t.kyc.step3Title}
                </p>
              </div>
            </div>
            {kyc.panVerified ? (
              <StatusChip variant="success" label={t.common.verified} />
            ) : (
              <button
                type="button"
                onClick={() => setActiveSheet("pan")}
                className="min-h-[34px] shrink-0 rounded-lg bg-brand px-2.5 text-[11px] font-semibold text-white hover:bg-brand-strong"
              >
                {t.kyc.verifyNow}
              </button>
            )}
          </div>

          {/* Additional DigiLocker Pulled Docs */}
          {kyc.digiLockerDocs && kyc.digiLockerDocs.length > 0 ? (
            <div className="rounded-xl border border-success/25 bg-success-tint/45 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-success">
                  {kyc.digiLockerDocs.length} {t.twoWayConsent.pulledCountLabel}
                </span>
                <span className="rounded-full border border-success/20 bg-surface px-2 py-0.5 text-[10px] font-bold text-success">
                  {t.twoWayConsent.officerSyncBadge}
                </span>
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {kyc.digiLockerDocs.map((doc) => (
                  <span
                    key={doc.docType}
                    className="rounded-lg border border-border bg-surface px-2 py-0.5 text-[11px] font-semibold text-ink"
                  >
                    {doc.title.split("(")[0].trim()}
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        {/* Final Officer Verification CTA — shown only once Aadhaar & PAN are ready and not yet verified */}
        {kyc.digiLockerDone && kyc.panVerified && kyc.status !== "verified" ? (
          <button
            type="button"
            onClick={() => setVerifyModalOpen(true)}
            className="mt-3.5 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-success px-4 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <ShieldCheck className="h-4 w-4" />
            <span>{t.kyc.verifyNow}</span>
          </button>
        ) : null}
      </div>

      {/* Focused Photo / Selfie Sheet — NEVER jumps to DigiLocker */}
      <BottomSheet
        open={activeSheet === "selfie"}
        onClose={() => setActiveSheet(null)}
        title={t.kyc.step1Title}
        subtitle={app.applicantName}
      >
        <SelfieLivenessFlow
          applicantName={app.applicantName}
          initialCaptured={kyc.profilePhotoCaptured}
          onComplete={(livenessScore) => {
            updateKyc(app.id, (prev) => ({
              ...prev,
              profilePhotoCaptured: true,
              livenessScore,
              status:
                prev.digiLockerDone && prev.panVerified
                  ? prev.status === "verified"
                    ? "verified"
                    : "completed"
                  : prev.status === "not_initiated"
                    ? "in_progress"
                    : prev.status,
            }));
            setActiveSheet(null);
          }}
        />
      </BottomSheet>

      {/* Focused DigiLocker / Aadhaar Sheet */}
      <BottomSheet
        open={activeSheet === "digilocker"}
        onClose={() => setActiveSheet(null)}
        title={t.kyc.step2Title}
        subtitle={app.applicantName}
      >
        <DigiLockerWizard
          defaultPhone={app.phone}
          applicantName={app.applicantName}
          leadId={app.leadId}
          applicationId={app.id}
          address={app.addresses.currentAddress}
          panHint={kyc.panNumber}
          initialDone={kyc.digiLockerDone}
          existingDocs={kyc.digiLockerDocs}
          onComplete={(payload) => {
            completeDigiLockerPull({
              leadId: app.leadId,
              applicationId: app.id,
              mode: linkedLead?.consents.preferredMode ?? "in_person_digilocker",
              locale,
              ...payload,
            });
            setActiveSheet(null);
          }}
        />
      </BottomSheet>

      {/* Focused PAN Verification Sheet */}
      <BottomSheet
        open={activeSheet === "pan"}
        onClose={() => setActiveSheet(null)}
        title={t.kyc.step3Title}
        subtitle={app.applicantName}
      >
        <PanVerifyFlow
          applicantName={app.applicantName}
          initialKyc={kyc}
          onComplete={(patch) => {
            updateKyc(app.id, (prev) => ({
              ...prev,
              ...patch,
            }));
            setActiveSheet(null);
          }}
        />
      </BottomSheet>

      {/* Single-Step Mark as Verified Modal (merged API/Manual mode selector inline) */}
      <ModalDialog
        open={verifyModalOpen}
        onClose={() => setVerifyModalOpen(false)}
        title={t.kyc.markVerifiedTitle}
      >
        <div className="space-y-3.5">
          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-success-tint px-3 py-2 text-xs text-success">
            <span className="flex items-center gap-1.5 font-medium">
              <MapPin className="h-4 w-4 shrink-0" />
              {gpsLocked ? t.kyc.gpsCaptured : "GPS lock ready"}
            </span>
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setVerifyMode("api")}
              className={cn(
                "min-h-[40px] rounded-xl border px-3 text-xs font-semibold transition-colors",
                verifyMode === "api"
                  ? "border-brand bg-brand-tint text-brand"
                  : "border-border bg-surface text-ink-muted"
              )}
            >
              {t.kyc.verifyWithApi}
            </button>
            <button
              type="button"
              onClick={() => setVerifyMode("manual")}
              className={cn(
                "min-h-[40px] rounded-xl border px-3 text-xs font-semibold transition-colors",
                verifyMode === "manual"
                  ? "border-brand bg-brand-tint text-brand"
                  : "border-border bg-surface text-ink-muted"
              )}
            >
              {t.kyc.verifyWithoutApi}
            </button>
          </div>

          <div>
            <label htmlFor="kyc-remarks" className="mb-1 block text-xs font-semibold text-ink">
              {t.kyc.remarksLabel}
            </label>
            <textarea
              id="kyc-remarks"
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full rounded-xl border border-border-strong p-3 text-xs text-ink focus:border-brand"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setVerifyModalOpen(false)}
              className="min-h-[44px] rounded-xl border border-border-strong bg-surface text-xs font-semibold text-ink-muted"
            >
              {t.common.reject}
            </button>
            <button
              type="button"
              onClick={handleApproveKyc}
              className="min-h-[44px] rounded-xl bg-brand text-xs font-semibold text-white hover:bg-brand-strong"
            >
              {t.common.approve}
            </button>
          </div>
        </div>
      </ModalDialog>

      <MobileOtpConsentSheet
        open={activeSheet === "consent"}
        onClose={() => setActiveSheet(null)}
        leadId={app.leadId}
        phone={app.phone}
        onComplete={() => setActiveSheet(null)}
      />
    </div>
  );
}
