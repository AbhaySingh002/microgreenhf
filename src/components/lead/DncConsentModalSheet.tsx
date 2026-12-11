"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  CheckCircle2,
  KeyRound,
  Lock,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { OtpInput } from "@/components/ui/OtpInput";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import { DEMO_CONSENT_OTP, kycGateway } from "@/lib/kycGateway";
import { getDeviceAuditString } from "@/lib/leadCatalog";
import type { DncConsentLog } from "@/types/los";

export type DigiLockerPrefillResult = {
  aadhaarMasked: string;
  ckycId: string;
  panNumber?: string;
  firstName: string;
  middleName: string;
  lastName: string;
  currentAddress: string;
  currentPincode: string;
  permanentAddress: string;
  permanentPincode: string;
  docCount: number;
};

type DncConsentModalSheetProps = {
  open: boolean;
  onClose: () => void;
  phone: string;
  customerName: string;
  firstName: string;
  middleName: string;
  lastName: string;
  currentAddress: string;
  currentPincode: string;
  verificationMode: "digilocker" | "manual";
  initialChannel?: "in_app_otp" | "sms_link";
  onComplete: (result: {
    log: DncConsentLog;
    digiLockerPrefill?: DigiLockerPrefillResult;
  }) => void;
};

export function DncConsentModalSheet({
  open,
  onClose,
  phone,
  customerName,
  firstName,
  middleName,
  lastName,
  currentAddress,
  currentPincode,
  verificationMode,
  initialChannel = "in_app_otp",
  onComplete,
}: DncConsentModalSheetProps) {
  const { t } = useTranslation();
  const termsRef = useRef<HTMLDivElement | null>(null);

  const [channel, setChannel] = useState<"in_app_otp" | "sms_link">(initialChannel);
  const [hasScrolledBottom, setHasScrolledBottom] = useState(false);
  const [checkedConsent, setCheckedConsent] = useState(false);
  const [smsDispatched, setSmsDispatched] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [step, setStep] = useState<"terms_otp" | "digilocker_fetch">("terms_otp");
  const [verifiedLog, setVerifiedLog] = useState<DncConsentLog | null>(null);
  const [pullingDigi, setPullingDigi] = useState(false);

  useEffect(() => {
    if (!open) return;
    setChannel(initialChannel);
    setHasScrolledBottom(false);
    setCheckedConsent(false);
    setSmsDispatched(false);
    setOtpSent(false);
    setOtp("");
    setOtpError("");
    setSecondsLeft(30);
    setStep("terms_otp");
    setVerifiedLog(null);
    setPullingDigi(false);
  }, [open, initialChannel]);

  useEffect(() => {
    if (!otpSent || secondsLeft <= 0) return;
    const timer = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [otpSent, secondsLeft]);

  const handleTermsScroll = () => {
    const el = termsRef.current;
    if (!el) return;
    if (el.scrollHeight - el.scrollTop <= el.clientHeight + 20) {
      setHasScrolledBottom(true);
    }
  };

  const scrollToTermsBottom = () => {
    const el = termsRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    setHasScrolledBottom(true);
  };

  const handleSendOtp = () => {
    if (channel === "sms_link") {
      setSmsDispatched(true);
    }
    setOtpSent(true);
    setSecondsLeft(30);
    setOtpError("");
  };

  const handleVerifyOtp = () => {
    const res = kycGateway.verifyOtp(otp);
    if (!res.valid) {
      setOtpError(t.twoWayConsent.otpRequiredErr);
      return;
    }

    const now = new Date();
    const formattedTs = now.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    const log: DncConsentLog = {
      otpRef: `OTP-${String(Date.now()).slice(-5)}`,
      acceptedAt: formattedTs,
      deviceOrIp: getDeviceAuditString(),
      scrolledToBottom: hasScrolledBottom,
      dncOverride: true,
      enquiryProcessing: true,
      channel,
    };

    if (verificationMode === "manual") {
      onComplete({ log });
      return;
    }

    setVerifiedLog(log);
    setStep("digilocker_fetch");
  };

  const handleRunDigiLockerPrefill = () => {
    if (!verifiedLog) return;
    setPullingDigi(true);
    window.setTimeout(() => {
      const displayName =
        [firstName, middleName, lastName].filter(Boolean).join(" ").trim() ||
        customerName ||
        "Meena Rajesh Sharma";
      const splitParts = displayName.split(/\s+/);
      const preFirst = firstName.trim() || splitParts[0] || "Meena";
      const preMid =
        middleName.trim() || (splitParts.length >= 3 ? splitParts[1] : "Rajesh");
      const preLast =
        lastName.trim() ||
        (splitParts.length >= 2 ? splitParts[splitParts.length - 1] : "Sharma");

      const resolvedCurPin = currentPincode.trim() || "302019";
      const resolvedCurAddr =
        currentAddress.trim() || "House No. 18, Ward 12, Heera Nagar, Jaipur";

      const result = kycGateway.pullDigiLockerDocuments(
        ["aadhaar", "pan", "udyam", "driving_license"],
        {
          leadId: "STAGE1-DRAFT",
          customerName: `${preFirst} ${preMid} ${preLast}`.replace(/\s+/g, " "),
          phone,
          address: resolvedCurAddr,
          pincode: resolvedCurPin,
        }
      );
      const panDoc = result.pulledDocs.find((d) => d.docType === "pan");

      onComplete({
        log: verifiedLog,
        digiLockerPrefill: {
          aadhaarMasked: result.aadhaarMasked,
          ckycId: result.ckycId,
          panNumber: panDoc?.docNumberMasked,
          firstName: result.profile.firstName,
          middleName: result.profile.middleName,
          lastName: result.profile.lastName,
          currentAddress: "",
          currentPincode: "",
          permanentAddress: result.profile.permanentAddress,
          permanentPincode: result.profile.permanentPincode,
          docCount: result.pulledDocs.length,
        },
      });
    }, 650);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.leadIntake.consentSheetTitle}
      subtitle={`+91 ${phone} · ${
        verificationMode === "digilocker"
          ? t.leadIntake.modeDigiBadge
          : t.leadIntake.modeManualBadge
      }`}
    >
      {step === "terms_otp" ? (
        <div className="space-y-3.5">
          {/* Consent Method Toggle */}
          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-surface-subtle p-1">
            <button
              type="button"
              onClick={() => setChannel("in_app_otp")}
              className={cn(
                "min-h-[40px] rounded-lg px-2.5 text-xs font-semibold transition-colors",
                channel === "in_app_otp"
                  ? "bg-surface text-brand shadow-xs"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {t.leadIntake.consentModeOtp}
            </button>
            <button
              type="button"
              onClick={() => setChannel("sms_link")}
              className={cn(
                "min-h-[40px] rounded-lg px-2.5 text-xs font-semibold transition-colors",
                channel === "sms_link"
                  ? "bg-surface text-brand shadow-xs"
                  : "text-ink-muted hover:text-ink"
              )}
            >
              {t.leadIntake.consentModeSmsLink}
            </button>
          </div>

          {channel === "sms_link" ? (
            <div className="rounded-xl border border-brand/25 bg-brand-tint/35 px-3 py-2.5 text-xs text-ink">
              <div className="flex items-center gap-1.5 font-bold text-brand">
                <MessageSquareText className="h-3.5 w-3.5 shrink-0" />
                <span>{t.leadIntake.smsLinkBannerTitle}</span>
              </div>
              <p className="mt-0.5 text-[11px] text-ink-muted">
                {smsDispatched
                  ? `${t.leadIntake.smsLinkSentNote} +91 ${phone}`
                  : t.leadIntake.smsLinkHelper}
              </p>
            </div>
          ) : null}

          {/* Scroll-to-Bottom Terms Container */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-ink">{t.leadIntake.termsTitle}</span>
              {!hasScrolledBottom ? (
                <button
                  type="button"
                  onClick={scrollToTermsBottom}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-tint px-2.5 py-0.5 text-[11px] font-bold text-brand hover:bg-blue-100"
                >
                  <span>{t.leadIntake.scrollToBottomBtn}</span>
                  <ArrowDown className="h-3 w-3" />
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-success-tint px-2.5 py-0.5 text-[11px] font-bold text-success">
                  <CheckCircle2 className="h-3 w-3" />
                  <span>{t.leadIntake.termsReadDone}</span>
                </span>
              )}
            </div>

            <div
              ref={termsRef}
              onScroll={handleTermsScroll}
              tabIndex={0}
              aria-label={t.leadIntake.termsTitle}
              className={cn(
                "max-h-[168px] space-y-2 overflow-y-auto rounded-xl border p-3 text-xs leading-relaxed text-ink transition-colors",
                hasScrolledBottom
                  ? "border-success/40 bg-success-tint/15"
                  : "border-border-strong bg-surface-subtle/50"
              )}
            >
              <p className="font-semibold text-ink">{t.leadIntake.termsClause1}</p>
              <p className="text-ink-muted">{t.leadIntake.termsClause2}</p>
              <p className="text-ink-muted">{t.leadIntake.termsClause3}</p>
              <p className="font-medium text-brand-strong">{t.leadIntake.termsClause4}</p>
            </div>
          </div>

          {/* Explicit DNC Override & Enquiry Checkbox */}
          <label
            className={cn(
              "flex min-h-[54px] items-start gap-2.5 rounded-xl border p-3 transition-colors",
              !hasScrolledBottom
                ? "cursor-not-allowed border-border bg-surface-subtle/50 opacity-60"
                : checkedConsent
                  ? "cursor-pointer border-success/45 bg-success-tint/30"
                  : "cursor-pointer border-brand/40 bg-surface hover:bg-surface-subtle"
            )}
          >
            <input
              type="checkbox"
              disabled={!hasScrolledBottom}
              checked={checkedConsent}
              onChange={(e) => setCheckedConsent(e.target.checked)}
              className="mt-0.5 h-5 w-5 rounded border-border-strong accent-brand"
            />
            <div className="min-w-0">
              <span className="block text-xs font-semibold leading-relaxed text-ink">
                {t.leadIntake.dncConsentCheckbox}
              </span>
              {!hasScrolledBottom ? (
                <span className="mt-0.5 block text-[11px] text-warning">
                  {t.leadIntake.unlockHint}
                </span>
              ) : null}
            </div>
          </label>

          {/* Send OTP / Verify OTP */}
          {!otpSent ? (
            <button
              type="button"
              disabled={!hasScrolledBottom || !checkedConsent}
              onClick={handleSendOtp}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark disabled:opacity-45"
            >
              <KeyRound className="h-4.5 w-4.5" />
              <span>
                {channel === "sms_link"
                  ? t.leadIntake.sendSmsLinkOtpBtn
                  : t.leadIntake.sendConsentOtpBtn}
              </span>
            </button>
          ) : (
            <div className="space-y-3 rounded-2xl border border-brand/25 bg-brand-tint/25 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-brand">
                  {t.otpConsent.otpSentDesc} +91 {phone}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOtp(DEMO_CONSENT_OTP);
                    setOtpError("");
                  }}
                  className="shrink-0 text-[11px] font-bold text-brand underline"
                >
                  {t.twoWayConsent.demoOtpFill}
                </button>
              </div>

              <OtpInput
                value={otp}
                onChange={(next) => {
                  setOtp(next);
                  setOtpError("");
                }}
              />
              {otpError ? (
                <p className="text-xs font-semibold text-danger">{otpError}</p>
              ) : null}

              <div className="flex items-center justify-between text-xs text-ink-muted">
                <span className="font-mono tabular-nums">
                  {secondsLeft > 0 ? `${t.otpConsent.resendIn} ${secondsLeft}s` : "OTP ready"}
                </span>
                <button
                  type="button"
                  disabled={secondsLeft > 0}
                  onClick={() => setSecondsLeft(30)}
                  className="font-semibold text-brand disabled:opacity-45"
                >
                  {t.otpConsent.sendOtp}
                </button>
              </div>

              <button
                type="button"
                onClick={handleVerifyOtp}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark"
              >
                <ShieldCheck className="h-4.5 w-4.5" />
                <span>
                  {verificationMode === "digilocker"
                    ? t.leadIntake.verifyAndFetchDigiBtn
                    : t.leadIntake.verifyPhoneDedupeBtn}
                </span>
              </button>
            </div>
          )}

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
            <Lock className="h-3 w-3" />
            <span>{t.leadIntake.auditStampNote}</span>
          </div>
        </div>
      ) : (
        /* Step 2 (DigiLocker mode only): Auto-Prefill Aadhaar Name + Current/Permanent Address */
        <div className="space-y-3.5">
          <div className="rounded-2xl border border-success/30 bg-success-tint/50 p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-success">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                {t.leadIntake.consentLoggedBadge} · {verifiedLog?.otpRef}
              </span>
            </div>
            <p className="mt-1 font-mono text-[11px] text-ink-muted">
              {verifiedLog?.acceptedAt} · {verifiedLog?.deviceOrIp}
            </p>
          </div>

          <div className="rounded-2xl border border-brand/25 bg-surface p-4 space-y-2.5 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-ink">{t.leadIntake.digiPrefillTitle}</h4>
                <p className="text-xs text-ink-muted">{t.leadIntake.digiPrefillSub}</p>
              </div>
            </div>

            <button
              type="button"
              disabled={pullingDigi}
              onClick={handleRunDigiLockerPrefill}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark disabled:opacity-65"
            >
              <ShieldCheck className="h-4.5 w-4.5" />
              <span>
                {pullingDigi
                  ? t.twoWayConsent.pullingDocs
                  : t.leadIntake.runDigiPrefillBtn}
              </span>
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}
