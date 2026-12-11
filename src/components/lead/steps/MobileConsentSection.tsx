"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  MessageSquareText,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { OptionCard } from "@/components/ui/OptionCard";
import { OtpInput } from "@/components/ui/OtpInput";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import { PHONE_REGEX } from "@/lib/formatters";
import { DEMO_CONSENT_OTP, kycGateway } from "@/lib/kycGateway";
import {
  checkPhoneDedupe,
  getDeviceAuditString,
  splitSingleFullName,
} from "@/lib/leadCatalog";
import type { Lead, LeadDraftState } from "@/types/los";

type MobileConsentSectionProps = {
  idPrefix: string;
  draft: LeadDraftState;
  leads: Lead[];
  onPatch: (patch: Partial<LeadDraftState>) => void;
  /** Optional leading field(s) inside the mobile card (e.g., Customer Full Name on S1). */
  topFieldSlot?: React.ReactNode;
  phoneAutoFocus?: boolean;
  /** Additional gate required before "Get OTP" activates (e.g., Customer Name on S1). */
  canRequestOtp?: boolean;
  onBeforeOtpRequest?: () => void;
  /** Sets kyc_mode to MANUAL on OTP verify when false (quick flows), preserves on F3. */
  preserveVerificationMode?: boolean;
  /** Optional callback fired immediately on OTP verification (e.g., S1 auto-advance). */
  onOtpVerified?: (nextDraft: LeadDraftState) => void;
};

/**
 * Shared mobile verification, live dedupe, and two-card consent section
 * used identically by both the 20-sec/BM quick flow (S1) and SO full flow (F3).
 */
export function MobileConsentSection({
  idPrefix,
  draft,
  leads,
  onPatch,
  topFieldSlot,
  phoneAutoFocus = false,
  canRequestOtp = true,
  onBeforeOtpRequest,
  preserveVerificationMode = false,
  onOtpVerified,
}: MobileConsentSectionProps) {
  const { t } = useTranslation();
  const otpInputRef = useRef<HTMLInputElement | null>(null);

  const [phoneTouched, setPhoneTouched] = useState(false);
  const [ackDuplicate, setAckDuplicate] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(30);

  const consentMode = draft.consentMode ?? "desk_otp";
  const phoneValid = PHONE_REGEX.test(draft.phone.trim());
  const dedupe = useMemo(() => checkPhoneDedupe(draft.phone, leads), [draft.phone, leads]);
  const matchingLead = useMemo(
    () =>
      dedupe.matchingLeadNo
        ? leads.find((l) => l.leadNo === dedupe.matchingLeadNo)
        : undefined,
    [dedupe.matchingLeadNo, leads]
  );

  useEffect(() => {
    if (!otpSent || secondsLeft <= 0) return;
    const timer = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [otpSent, secondsLeft]);

  const getOtpEnabled =
    canRequestOtp &&
    phoneValid &&
    Boolean(draft.dncConsentChecked);

  const handleGetOtp = () => {
    setPhoneTouched(true);
    onBeforeOtpRequest?.();
    if (!getOtpEnabled) return;
    setOtpSent(true);
    setOtp("");
    setOtpError("");
    setSecondsLeft(30);
    window.requestAnimationFrame(() => otpInputRef.current?.focus());
  };

  const verifyOtpCode = (code: string) => {
    const res = kycGateway.verifyOtp(code);
    if (!res.valid) {
      setOtpError(
        res.reason === "mismatch"
          ? "Wrong OTP entered. Try demo code 482910."
          : t.twoWayConsent.otpRequiredErr
      );
      return;
    }

    const log = {
      otpRef: `OTP-${String(Date.now()).slice(-5)}`,
      acceptedAt: new Date().toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
      deviceOrIp: getDeviceAuditString(),
      scrolledToBottom: true,
      dncOverride: true,
      enquiryProcessing: true,
      channel: "in_app_otp" as const,
    };

    const namePatch = draft.customerNameSingle?.trim()
      ? splitSingleFullName(draft.customerNameSingle)
      : undefined;

    const nextPatch: Partial<LeadDraftState> = {
      ...(namePatch
        ? {
            firstName: draft.firstName || namePatch.firstName,
            middleName: draft.middleName || namePatch.middleName,
            lastName: draft.lastName || namePatch.lastName,
          }
        : {}),
      ...(preserveVerificationMode
        ? {}
        : { kyc_mode: "MANUAL", verificationMode: "manual" }),
      dncConsentLog: log,
      b2OtpVerified: true,
    };
    onPatch(nextPatch);
    onOtpVerified?.({ ...draft, ...nextPatch });
  };

  const phoneErr =
    phoneTouched && !phoneValid ? "Enter 10 digits starting 6–9" : "";

  return (
    <div className="space-y-4">
      {/* Mobile (+ optional name slot) + Live Dedupe */}
      <div className="space-y-3.5 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        {topFieldSlot}

        <div>
          <label
            htmlFor={`${idPrefix}-phone`}
            className="mb-1.5 block text-sm font-semibold text-ink"
          >
            {t.addLead.phoneNumber} <span className="text-danger">*</span>
          </label>
          <div className="relative">
            <span
              className="pointer-events-none absolute top-3 left-3.5 font-mono text-base font-bold text-ink-muted"
              aria-hidden="true"
            >
              +91
            </span>
            <input
              id={`${idPrefix}-phone`}
              name="phone"
              type="tel"
              inputMode="numeric"
              autoFocus={phoneAutoFocus}
              autoComplete="tel-national"
              maxLength={10}
              aria-invalid={Boolean(phoneErr)}
              aria-describedby={
                phoneErr ? `${idPrefix}-phone-err` : `${idPrefix}-dedupe-live`
              }
              value={draft.phone}
              onChange={(e) => {
                setAckDuplicate(false);
                onPatch({
                  phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                  dncConsentLog: null,
                  b2OtpVerified: false,
                });
                setOtpSent(false);
              }}
              onBlur={() => setPhoneTouched(true)}
              placeholder="98290 12345"
              className={cn(
                "min-h-[48px] w-full rounded-xl border bg-surface pr-4 pl-13 font-mono text-base font-semibold text-ink tabular-nums focus:border-brand",
                phoneErr ? "border-danger" : "border-border-strong"
              )}
            />
          </div>

          {phoneErr ? (
            <p
              id={`${idPrefix}-phone-err`}
              className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-danger"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{phoneErr}</span>
            </p>
          ) : (
            <div id={`${idPrefix}-dedupe-live`} className="mt-2">
              {phoneValid && !dedupe.duplicate ? (
                <StatusChip variant="success" label="New customer" />
              ) : null}

              {phoneValid && dedupe.duplicate && !ackDuplicate ? (
                <div className="rounded-xl border border-amber-200 bg-warning-tint p-3 text-xs">
                  <div className="flex items-start gap-2">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-ink">
                        Existing lead found: {dedupe.matchingLeadName} (
                        {dedupe.matchingLeadNo})
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        {matchingLead ? (
                          <Link
                            href={`/leads/${matchingLead.id}`}
                            className="font-bold text-brand underline"
                          >
                            {t.common.viewProfile}
                          </Link>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => setAckDuplicate(true)}
                          className="min-h-[44px] font-bold text-warning underline"
                        >
                          {t.leadFlows.continueAnyway}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </div>
      </div>

      {/* Unified Two-Card Consent & Verification Mode Switcher */}
      <fieldset className="space-y-2.5">
        <legend className="text-xs font-bold uppercase tracking-wide text-ink-muted">
          Consent & verification
        </legend>

        <OptionCard
          mode="radio"
          name={`${idPrefix}ConsentMode`}
          value="desk_otp"
          icon={Phone}
          title={t.leadFlows.a1WithMeTitle}
          description={t.leadFlows.a1WithMeDesc}
          selected={consentMode === "desk_otp"}
          onSelect={() => {
            onPatch({ consentMode: "desk_otp" });
            setOtpSent(false);
          }}
        />

        {consentMode === "desk_otp" ? (
          <div className="space-y-3 rounded-2xl border border-brand/25 bg-brand-tint/25 p-3.5">
            {draft.dncConsentLog ? (
              <div className="flex items-center justify-between gap-2 text-xs font-bold text-success">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {t.leadIntake.consentLoggedBadge} · {draft.dncConsentLog.otpRef}
                  </span>
                </span>
              </div>
            ) : !otpSent ? (
              <>
                <label className="flex min-h-[48px] cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-surface p-3">
                  <input
                    type="checkbox"
                    checked={Boolean(draft.dncConsentChecked)}
                    onChange={(e) => onPatch({ dncConsentChecked: e.target.checked })}
                    className="mt-0.5 h-5 w-5 shrink-0 rounded accent-brand"
                  />
                  <span className="text-xs leading-relaxed text-ink">
                    {t.leadFlows.a1WithMeCheckbox}
                  </span>
                </label>

                <button
                  type="button"
                  disabled={!getOtpEnabled}
                  onClick={handleGetOtp}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-45"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{t.twoWayConsent.getOtpBtn}</span>
                </button>
              </>
            ) : (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-brand">
                    {t.otpConsent.enterOtpLabel} (+91 {draft.phone})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtp(DEMO_CONSENT_OTP);
                      verifyOtpCode(DEMO_CONSENT_OTP);
                    }}
                    className="min-h-[44px] font-bold text-brand underline"
                  >
                    {t.leadWizard.fillDemoOtp}
                  </button>
                </div>

                <OtpInput
                  value={otp}
                  firstInputRef={otpInputRef}
                  onChange={(val) => {
                    setOtp(val);
                    setOtpError("");
                  }}
                  onComplete={verifyOtpCode}
                  hasError={Boolean(otpError)}
                  errorId={`${idPrefix}-otp-err`}
                />

                {otpError ? (
                  <p id={`${idPrefix}-otp-err`} className="text-xs font-semibold text-danger">
                    {otpError}
                  </p>
                ) : null}

                <div className="flex items-center justify-between text-[11px] text-ink-muted">
                  <span className="font-mono tabular-nums">
                    {secondsLeft > 0 ? `Resend in ${secondsLeft}s` : "Ready to resend"}
                  </span>
                  <button
                    type="button"
                    disabled={secondsLeft > 0}
                    onClick={() => setSecondsLeft(30)}
                    className="min-h-[44px] font-bold text-brand disabled:opacity-40"
                  >
                    {t.otpConsent.sendOtp}
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : null}

        <OptionCard
          mode="radio"
          name={`${idPrefix}ConsentMode`}
          value="remote_link"
          icon={MessageSquareText}
          title={t.leadFlows.a1AwayTitle}
          description={t.leadFlows.a1AwayDesc}
          selected={consentMode === "remote_link"}
          onSelect={() => {
            onPatch({
              consentMode: "remote_link",
              dncConsentLog: null,
              b2OtpVerified: false,
            });
            setOtpSent(false);
          }}
        />

        {consentMode === "remote_link" ? (
          <div className="rounded-xl border border-brand/25 bg-brand-tint/35 px-3.5 py-2.5 text-xs font-medium text-brand-strong">
            {t.leadFlows.a1AwayNotice}
          </div>
        ) : null}
      </fieldset>
    </div>
  );
}
