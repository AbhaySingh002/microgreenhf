"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  ExternalLink,
  Link2,
  MessageCircle,
  RefreshCw,
  Send,
  ShieldCheck,
  Smartphone,
  XCircle,
} from "lucide-react";
import { DigiLockerDocumentPicker } from "@/components/kyc/DigiLockerDocumentPicker";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { OtpInput } from "@/components/ui/OtpInput";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import {
  DEMO_CONSENT_OTP,
  buildWhatsappShareHref,
  formatConsentCountdown,
  kycGateway,
} from "@/lib/kycGateway";
import type { ConsentLinkChannel, ConsentLinkSession, Lead } from "@/types/los";

type MobileOtpConsentSheetProps = {
  open: boolean;
  onClose: () => void;
  leadId: string;
  phone: string;
  onComplete: () => void;
  initialMode?: "choose" | "way2_link";
};

type SheetStep = "choose" | "way1_consent" | "way1_otp" | "way1_digilocker" | "way2_link";

function getSessionStatusLabel(
  status: ConsentLinkSession["status"],
  expired: boolean,
  t: ReturnType<typeof useTranslation>["t"]
) {
  if (expired || status === "expired") return t.twoWayConsent.linkStatusExpired;
  switch (status) {
    case "revoked":
      return t.twoWayConsent.linkStatusRevoked;
    case "digilocker_completed":
      return t.twoWayConsent.linkStatusDone;
    case "otp_verified":
      return t.twoWayConsent.linkStatusOtp;
    case "opened":
      return t.twoWayConsent.linkStatusOpened;
    default:
      return t.twoWayConsent.linkStatusSent;
  }
}

export function MobileOtpConsentSheet({
  open,
  onClose,
  leadId,
  phone,
  onComplete,
  initialMode = "choose",
}: MobileOtpConsentSheetProps) {
  const router = useRouter();
  const { locale, t } = useTranslation();
  const {
    leads,
    applications,
    verifyLeadPhone,
    updateLeadConsents,
    createOrRefreshConsentLink,
    revokeConsentSession,
    completeDigiLockerPull,
  } = useLosStore();

  const lead: Lead | undefined = useMemo(
    () => leads.find((l) => l.id === leadId || l.leadNo === leadId),
    [leads, leadId]
  );
  const linkedApp = useMemo(
    () => applications.find((a) => a.leadId === lead?.id),
    [applications, lead?.id]
  );

  const [step, setStep] = useState<SheetStep>(initialMode);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copied, setCopied] = useState(false);
  const [dispatchNotice, setDispatchNotice] = useState<string | null>(null);
  const [consents, setConsents] = useState({
    bureauPull: true,
    accountAggregator: true,
    ckycDigiLocker: true,
    geoLocation: true,
  });

  useEffect(() => {
    if (!open) return;
    setStep(initialMode);
    setOtp("");
    setOtpError("");
    setSecondsLeft(30);
    setCopied(false);
    setDispatchNotice(null);
    setNowMs(Date.now());
    if (lead?.consents) {
      setConsents({
        bureauPull: lead.consents.bureauPull || true,
        accountAggregator: lead.consents.accountAggregator || true,
        ckycDigiLocker: lead.consents.ckycDigiLocker || true,
        geoLocation: lead.consents.geoLocation || true,
      });
    }
  }, [open, initialMode, lead?.id]);

  // OTP resend countdown
  useEffect(() => {
    if (step !== "way1_otp" || secondsLeft <= 0) return;
    const timer = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [step, secondsLeft]);

  // Live link expiry ticker
  useEffect(() => {
    if (!open || step !== "way2_link") return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [open, step]);

  const activeSession = lead?.consentSession;
  const sessionExpired = activeSession
    ? kycGateway.isSessionExpired(activeSession, nowMs)
    : false;

  const fullConsentUrl = useMemo(() => {
    if (!activeSession) return "";
    if (typeof window !== "undefined") {
      return `${window.location.origin}${activeSession.shortUrl}`;
    }
    return activeSession.shortUrl;
  }, [activeSession]);

  const handleStartWay1 = () => {
    const alreadyConsented = Boolean(
      lead?.phoneVerified && lead.consents.bureauPull && lead.consents.ckycDigiLocker
    );
    if (alreadyConsented) {
      setStep("way1_digilocker");
      return;
    }
    setStep("way1_consent");
  };

  const handleConfirmWay1Consent = () => {
    updateLeadConsents(lead?.id ?? leadId, {
      ...consents,
      consentLanguage: locale,
      preferredMode: "in_person_digilocker",
    });
    if (lead?.phoneVerified) {
      setStep("way1_digilocker");
    } else {
      setOtp("");
      setOtpError("");
      setSecondsLeft(30);
      setStep("way1_otp");
    }
  };

  const handleVerifyWay1Otp = () => {
    const res = kycGateway.verifyOtp(otp);
    if (!res.valid) {
      setOtpError(t.twoWayConsent.otpRequiredErr);
      return;
    }
    verifyLeadPhone(lead?.id ?? leadId);
    setStep("way1_digilocker");
  };

  const handleEnterWay2 = (channel: ConsentLinkChannel = "whatsapp") => {
    const targetId = lead?.id ?? leadId;
    if (!activeSession || kycGateway.isSessionExpired(activeSession)) {
      createOrRefreshConsentLink(targetId, channel);
    }
    setStep("way2_link");
  };

  const handleDispatchChannel = (channel: ConsentLinkChannel) => {
    const session = createOrRefreshConsentLink(lead?.id ?? leadId, channel);
    if (!session) return;
    setDispatchNotice(
      channel === "whatsapp" ? t.twoWayConsent.channelWhatsapp : t.twoWayConsent.channelSms
    );
  };

  const handleCopyUrl = async () => {
    if (!fullConsentUrl) return;
    try {
      await navigator.clipboard.writeText(fullConsentUrl);
    } catch {
      // Clipboard may be restricted in headless mode
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.otpConsent.title}
      subtitle={`${lead?.customerName ?? ""} · +91 ${phone}`}
    >
      {/* Step 0: Two-Way Choice */}
      {step === "choose" ? (
        <div className="space-y-3">
          <div>
            <p className="text-sm font-bold text-ink">{t.twoWayConsent.chooseHeading}</p>
            <p className="mt-0.5 text-xs text-ink-muted">{t.twoWayConsent.chooseSub}</p>
          </div>

          {/* Way 1: Continue with DigiLocker */}
          <button
            type="button"
            onClick={handleStartWay1}
            className="w-full rounded-2xl border border-brand/35 bg-brand-tint/35 p-4 text-left transition-colors hover:bg-brand-tint/55"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <span className="inline-block rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold text-brand">
                    {t.twoWayConsent.way1Badge}
                  </span>
                  <h4 className="mt-1 text-sm font-bold text-ink">{t.twoWayConsent.way1Title}</h4>
                </div>
              </div>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {t.twoWayConsent.way1Desc}
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-brand">
              <span>{t.twoWayConsent.way1Cta}</span>
              <span aria-hidden>→</span>
            </div>
          </button>

          {/* Way 2: Send Customer Consent Link */}
          <button
            type="button"
            onClick={() => handleEnterWay2("whatsapp")}
            className="w-full rounded-2xl border border-border bg-surface p-4 text-left shadow-xs transition-colors hover:border-brand/35 hover:bg-surface-subtle"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-tint text-success">
                  <Send className="h-5 w-5" />
                </div>
                <div>
                  <span className="inline-block rounded-full bg-success-tint px-2 py-0.5 text-[10px] font-bold text-success">
                    {t.twoWayConsent.way2Badge}
                  </span>
                  <h4 className="mt-1 text-sm font-bold text-ink">{t.twoWayConsent.way2Title}</h4>
                </div>
              </div>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              {t.twoWayConsent.way2Desc}
            </p>
            <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-success">
              <span>{t.twoWayConsent.way2Cta}</span>
              <span aria-hidden>→</span>
            </div>
          </button>

          <p className="text-center text-[11px] text-ink-muted">
            {t.twoWayConsent.gatewayLabel}
          </p>
        </div>
      ) : null}

      {/* Way 1 Step A: Inline Consents */}
      {step === "way1_consent" ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setStep("choose")}
            className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.common.back}</span>
          </button>

          <div className="rounded-xl border border-brand/20 bg-brand-tint/45 px-3 py-2 text-xs font-medium text-brand-strong">
            {t.otpConsent.consentSubtitle}
          </div>

          <div className="space-y-2">
            {(
              [
                { key: "ckycDigiLocker", label: t.otpConsent.consentDigiLocker },
                { key: "bureauPull", label: t.otpConsent.consentBureau },
                { key: "accountAggregator", label: t.otpConsent.consentAa },
                { key: "geoLocation", label: t.otpConsent.consentGeo },
              ] as const
            ).map((item) => (
              <label
                key={item.key}
                className="flex min-h-[48px] cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-surface p-3 hover:bg-surface-subtle"
              >
                <input
                  type="checkbox"
                  checked={consents[item.key]}
                  onChange={(e) =>
                    setConsents((prev) => ({ ...prev, [item.key]: e.target.checked }))
                  }
                  className="mt-0.5 h-4.5 w-4.5 rounded border-border-strong accent-brand"
                />
                <span className="text-xs leading-relaxed text-ink">{item.label}</span>
              </label>
            ))}
          </div>

          <button
            type="button"
            disabled={!consents.bureauPull || !consents.ckycDigiLocker}
            onClick={handleConfirmWay1Consent}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark disabled:opacity-45"
          >
            <ShieldCheck className="h-4.5 w-4.5" />
            <span>{t.twoWayConsent.launchDigiLockerBtn}</span>
          </button>
        </div>
      ) : null}

      {/* Way 1 Step B: Inline Mobile OTP (if unverified) */}
      {step === "way1_otp" ? (
        <div className="space-y-4">
          <button
            type="button"
            onClick={() => setStep("way1_consent")}
            className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.common.back}</span>
          </button>

          <div className="rounded-2xl border border-brand/20 bg-brand-tint/45 p-3.5">
            <p className="text-xs font-semibold text-brand">{t.otpConsent.otpSentTitle}</p>
            <p className="mt-0.5 text-sm font-medium text-ink">
              {t.otpConsent.otpSentDesc} <span className="font-mono font-bold">+91 {phone}</span>
            </p>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-ink-muted">
                {t.otpConsent.enterOtpLabel}
              </label>
              <button
                type="button"
                onClick={() => {
                  setOtp(DEMO_CONSENT_OTP);
                  setOtpError("");
                }}
                className="text-xs font-semibold text-brand hover:underline"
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
            {otpError ? <p className="mt-1.5 text-xs font-semibold text-danger">{otpError}</p> : null}
          </div>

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
            onClick={handleVerifyWay1Otp}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark"
          >
            <CheckCircle2 className="h-4.5 w-4.5" />
            <span>{t.twoWayConsent.verifyAndOpenDigi}</span>
          </button>
        </div>
      ) : null}

      {/* Way 1 Step C: Embedded DigiLocker Multi-Doc Pull */}
      {step === "way1_digilocker" ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => setStep("choose")}
            className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.common.back}</span>
          </button>

          <DigiLockerDocumentPicker
            mode="officer"
            applicantContext={{
              leadId: lead?.id ?? leadId,
              applicationId: linkedApp?.id,
              customerName: lead?.customerName ?? "Borrower",
              phone: lead?.phone ?? phone,
              address: lead?.address,
              pincode: lead?.pincode,
              panHint: linkedApp?.kyc.panNumber,
            }}
            initialPulledDocs={linkedApp?.kyc.digiLockerDocs}
            onComplete={(payload) => {
              completeDigiLockerPull({
                leadId: lead?.id ?? leadId,
                applicationId: linkedApp?.id,
                mode: "in_person_digilocker",
                locale,
                ...payload,
              });
              onComplete();
            }}
          />
        </div>
      ) : null}

      {/* Way 2: Remote Customer Consent Link */}
      {step === "way2_link" && activeSession ? (
        <div className="space-y-3.5">
          <button
            type="button"
            onClick={() => setStep("choose")}
            className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-ink-muted hover:text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.common.back}</span>
          </button>

          {/* Status & Countdown Bar */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-surface-subtle p-3">
            <div className="flex items-center gap-2 min-w-0">
              {activeSession.status === "digilocker_completed" ? (
                <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-success" />
              ) : sessionExpired || activeSession.status === "revoked" ? (
                <XCircle className="h-4.5 w-4.5 shrink-0 text-danger" />
              ) : (
                <Clock3 className="h-4.5 w-4.5 shrink-0 text-brand" />
              )}
              <span className="truncate text-xs font-bold text-ink">
                {getSessionStatusLabel(activeSession.status, sessionExpired, t)}
              </span>
            </div>
            {activeSession.status !== "digilocker_completed" && !sessionExpired ? (
              <span className="shrink-0 rounded-full bg-surface px-2.5 py-0.5 font-mono text-[11px] font-bold text-brand tabular-nums border border-border">
                {formatConsentCountdown(activeSession.expiresAt, nowMs)}
              </span>
            ) : null}
          </div>

          {dispatchNotice ? (
            <div className="rounded-xl border border-success/30 bg-success-tint px-3 py-2 text-xs font-semibold text-success">
              {dispatchNotice} · +91 {phone}
            </div>
          ) : null}

          {/* Share URL Box */}
          <div className="rounded-2xl border border-border bg-surface p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-muted">
              <Link2 className="h-3.5 w-3.5 text-brand" />
              <span>{t.twoWayConsent.way2Title}</span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle px-3 py-2">
              <span className="truncate font-mono text-xs text-ink">{activeSession.shortUrl}</span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-surface px-2.5 text-xs font-semibold text-brand border border-border hover:bg-brand-tint/30"
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copied ? t.twoWayConsent.copiedLink : t.twoWayConsent.copyLink}</span>
              </button>
            </div>
          </div>

          {/* WhatsApp & SMS Share Triggers */}
          <div className="grid grid-cols-2 gap-2">
            <a
              href={buildWhatsappShareHref(
                phone,
                lead?.customerName ?? "Customer",
                fullConsentUrl
              )}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => handleDispatchChannel("whatsapp")}
              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-success px-3 text-xs font-semibold text-white shadow-xs hover:opacity-95"
            >
              <MessageCircle className="h-4 w-4" />
              <span>{t.twoWayConsent.channelWhatsapp}</span>
            </a>

            <button
              type="button"
              onClick={() => handleDispatchChannel("sms")}
              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle"
            >
              <Smartphone className="h-4 w-4 text-brand" />
              <span>{t.twoWayConsent.channelSms}</span>
            </button>
          </div>

          {/* Board Demo Shortcut: Open Customer Self-Service View Directly */}
          <div className="rounded-2xl border border-brand/25 bg-brand-tint/35 p-3 space-y-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                router.push(activeSession.shortUrl);
              }}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark"
            >
              <ExternalLink className="h-4.5 w-4.5" />
              <span>{t.twoWayConsent.openDemoLink}</span>
            </button>

            <div className="flex items-center justify-between gap-2 pt-0.5 text-xs">
              <Link
                href={activeSession.shortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-brand hover:underline"
              >
                {activeSession.shortUrl} ↗
              </Link>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => createOrRefreshConsentLink(lead?.id ?? leadId, "whatsapp")}
                  className="inline-flex items-center gap-1 font-semibold text-brand hover:underline"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>{t.twoWayConsent.regenerateLink}</span>
                </button>
                {activeSession.status !== "digilocker_completed" &&
                activeSession.status !== "revoked" ? (
                  <button
                    type="button"
                    onClick={() => revokeConsentSession(lead?.id ?? leadId)}
                    className="font-semibold text-danger hover:underline"
                  >
                    {t.twoWayConsent.revokeLink}
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </BottomSheet>
  );
}
