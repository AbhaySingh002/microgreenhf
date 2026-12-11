"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  KeyRound,
  Lock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { DigiLockerDocumentPicker } from "@/components/kyc/DigiLockerDocumentPicker";
import { LanguageSwitcher } from "@/components/layout/LanguageSwitcher";
import { MghfLogo } from "@/components/layout/MghfLogo";
import { OtpInput } from "@/components/ui/OtpInput";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import { formatInr } from "@/lib/formatters";
import { DEMO_CONSENT_OTP, formatConsentCountdown } from "@/lib/kycGateway";

type RemoteStep = "consent_otp" | "digilocker" | "receipt";

export function RemoteConsentJourneyView({ token }: { token: string }) {
  const { locale, t } = useTranslation();
  const {
    hydrated,
    getConsentSessionContext,
    markConsentSessionOpened,
    verifyConsentSessionOtp,
    completeDigiLockerPull,
  } = useLosStore();

  const ctx = getConsentSessionContext(token);

  const [step, setStep] = useState<RemoteStep>("consent_otp");
  const [stepInitialized, setStepInitialized] = useState(false);
  const [otpRequested, setOtpRequested] = useState(false);
  const [otp, setOtp] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(30);
  const [errorMsg, setErrorMsg] = useState("");
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [consents, setConsents] = useState({
    ckycDigiLocker: true,
    bureauPull: true,
    accountAggregator: true,
    geoLocation: true,
  });

  // Mark link opened and sync initial step once store has hydrated from localStorage
  useEffect(() => {
    if (!hydrated || !ctx) return;
    markConsentSessionOpened(token);
    if (!stepInitialized) {
      if (ctx.session.status === "digilocker_completed") {
        setStep("receipt");
      } else if (ctx.session.status === "otp_verified") {
        setStep("digilocker");
      } else {
        setStep("consent_otp");
      }
      setStepInitialized(true);
    }
  }, [hydrated, ctx, token, markConsentSessionOpened, stepInitialized]);

  // Countdown tickers
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!otpRequested || secondsLeft <= 0) return;
    const timer = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [otpRequested, secondsLeft]);

  if (!hydrated) {
    return (
      <div className="flex min-h-full items-center justify-center bg-canvas p-6">
        <div className="w-full rounded-2xl border border-border bg-surface p-6 text-center text-sm text-ink-muted">
          {t.common.loading}
        </div>
      </div>
    );
  }

  // Invalid, revoked, or expired token
  if (!ctx || ctx.expired || ctx.session.status === "revoked") {
    return (
      <div className="flex min-h-full flex-col bg-canvas p-4">
        <div className="flex items-center justify-between gap-2 pb-3">
          <Link
            href="/"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.twoWayConsent.backToOfficerDemo}</span>
          </Link>
          <LanguageSwitcher />
        </div>

        <div className="my-auto rounded-2xl border border-border bg-surface p-6 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-danger-tint text-danger">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-base font-bold text-ink">{t.twoWayConsent.expiredTitle}</h1>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
            {t.twoWayConsent.expiredDesc}
          </p>
          <Link
            href="/"
            className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
          >
            {t.twoWayConsent.backToOfficerDemo}
          </Link>
        </div>
      </div>
    );
  }

  const { lead, app, session } = ctx;
  const officerBackHref = app ? `/applications/${app.id}` : "/";

  const handleGetOtp = () => {
    if (!consents.ckycDigiLocker || !consents.bureauPull) {
      setErrorMsg(t.twoWayConsent.consentRequiredErr);
      return;
    }
    setErrorMsg("");
    setOtpRequested(true);
    setSecondsLeft(30);
  };

  const handleVerifyOtpAndSubmit = () => {
    if (!consents.ckycDigiLocker || !consents.bureauPull) {
      setErrorMsg(t.twoWayConsent.consentRequiredErr);
      return;
    }
    const res = verifyConsentSessionOtp(token, otp, {
      ...consents,
      consentLanguage: locale,
      preferredMode: "remote_consent_link",
    });
    if (!res.ok) {
      setErrorMsg(t.twoWayConsent.otpRequiredErr);
      return;
    }
    setErrorMsg("");
    setStep("digilocker");
  };

  return (
    <div className="flex min-h-full flex-col bg-canvas pb-8">
      {/* Presenter Shortcut + Language Bar */}
      <div className="flex items-center justify-between gap-2 border-b border-border bg-surface px-3.5 py-2.5">
        <Link
          href={officerBackHref}
          className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-border bg-surface-subtle px-2.5 text-[11px] font-semibold text-ink hover:bg-brand-tint/35"
        >
          <ArrowLeft className="h-3.5 w-3.5 text-brand" />
          <span className="truncate">{t.twoWayConsent.backToOfficerDemo}</span>
        </Link>
        <LanguageSwitcher />
      </div>

      {/* Borrower Header Card */}
      <header className="bg-brand px-4 pb-5 pt-4 text-white">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="rounded-xl bg-white px-2 py-1">
              <MghfLogo className="h-5 w-auto" />
            </div>
            <div>
              <p className="text-xs font-bold tracking-tight">{t.brand.shortName}</p>
              <p className="text-[11px] text-white/80">{t.twoWayConsent.gatewayLabel}</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums">
            <Clock3 className="h-3 w-3" />
            {formatConsentCountdown(session.expiresAt, nowMs)}
          </span>
        </div>

        {/* 3-Step Horizontal Stepper */}
        <div className="mt-4 grid grid-cols-3 gap-1.5">
          {(
            [
              { id: "consent_otp", label: "1. Consent & OTP" },
              { id: "digilocker", label: "2. DigiLocker" },
              { id: "receipt", label: "3. Receipt" },
            ] as const
          ).map((item, idx) => {
            const active = step === item.id;
            const passed =
              (idx === 0 && step !== "consent_otp") ||
              (idx === 1 && step === "receipt");
            return (
              <div
                key={item.id}
                className={cn(
                  "rounded-lg px-2 py-1.5 text-center text-[11px] font-semibold transition-colors",
                  active
                    ? "bg-white text-brand font-bold"
                    : passed
                      ? "bg-success text-white"
                      : "bg-white/15 text-white/80"
                )}
              >
                {item.label}
              </div>
            );
          })}
        </div>
      </header>

      <main className="flex-1 space-y-3.5 px-3.5 pt-4">
        {/* Applicant Summary Strip */}
        <section className="rounded-2xl border border-border bg-surface p-3.5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-ink-muted">{t.leadDetail.leadNo}: {lead.leadNo}</p>
              <h1 className="truncate text-base font-bold text-ink">{lead.customerName}</h1>
              <p className="font-mono text-xs text-ink-muted tabular-nums">
                +91 {lead.phone} · {lead.product}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-muted">
                {t.addLead.requestedAmount}
              </p>
              <p className="font-mono text-sm font-bold text-brand tabular-nums">
                {formatInr(app?.requestedAmount ?? lead.requestedAmount)}
              </p>
            </div>
          </div>
        </section>

        {/* STEP 1: Read Consents + Get OTP + Enter OTP + Submit -> DigiLocker */}
        {step === "consent_otp" ? (
          <section className="space-y-3.5 rounded-2xl border border-border bg-surface p-4 shadow-xs">
            <div>
              <h2 className="text-sm font-bold text-ink">{t.twoWayConsent.remoteWelcomeTitle}</h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {t.twoWayConsent.remoteWelcomeSub}
              </p>
            </div>

            <div className="space-y-2">
              {(
                [
                  { key: "ckycDigiLocker", label: t.otpConsent.consentDigiLocker },
                  { key: "bureauPull", label: t.otpConsent.consentBureau },
                  { key: "accountAggregator", label: t.otpConsent.consentAa },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex min-h-[48px] cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-surface-subtle/50 p-3 hover:bg-surface-subtle"
                >
                  <input
                    type="checkbox"
                    checked={consents[item.key]}
                    onChange={(e) => {
                      setErrorMsg("");
                      setConsents((prev) => ({ ...prev, [item.key]: e.target.checked }));
                    }}
                    className="mt-0.5 h-4.5 w-4.5 rounded border-border-strong accent-brand"
                  />
                  <span className="text-xs leading-relaxed text-ink">{item.label}</span>
                </label>
              ))}
            </div>

            {!otpRequested ? (
              <button
                type="button"
                onClick={handleGetOtp}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark"
              >
                <KeyRound className="h-4.5 w-4.5" />
                <span>{t.twoWayConsent.getOtpBtn}</span>
              </button>
            ) : (
              <div className="space-y-3 rounded-2xl border border-brand/25 bg-brand-tint/30 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-brand">
                    {t.otpConsent.otpSentDesc} +91 {lead.phone}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setOtp(DEMO_CONSENT_OTP);
                      setErrorMsg("");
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
                    setErrorMsg("");
                  }}
                />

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
                    {t.twoWayConsent.getOtpBtn}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleVerifyOtpAndSubmit}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark"
                >
                  <ShieldCheck className="h-4.5 w-4.5" />
                  <span>{t.twoWayConsent.verifyAndOpenDigi}</span>
                </button>
              </div>
            )}

            {errorMsg ? (
              <p className="text-xs font-semibold text-danger">{errorMsg}</p>
            ) : null}

            <div className="flex items-center justify-center gap-1.5 text-[11px] text-ink-muted">
              <Lock className="h-3 w-3" />
              <span>256-bit TLS · DPDP Explicit Consent</span>
            </div>
          </section>
        ) : null}

        {/* STEP 2: DigiLocker Multi-Document Pull */}
        {step === "digilocker" ? (
          <section className="space-y-2">
            <DigiLockerDocumentPicker
              mode="borrower"
              applicantContext={{
                leadId: lead.id,
                applicationId: app?.id,
                customerName: lead.customerName,
                phone: lead.phone,
                address: lead.address,
                pincode: lead.pincode,
                panHint: app?.kyc.panNumber,
              }}
              initialPulledDocs={app?.kyc.digiLockerDocs}
              onComplete={(payload) => {
                completeDigiLockerPull({
                  leadId: lead.id,
                  applicationId: app?.id,
                  token,
                  mode: "remote_consent_link",
                  locale,
                  ...payload,
                });
                setStep("receipt");
              }}
            />
          </section>
        ) : null}

        {/* STEP 3: Confirmed DPDP Consent & Document Receipt */}
        {step === "receipt" ? (
          <section className="space-y-4 rounded-2xl border border-success/35 bg-surface p-5 shadow-xs">
            <div className="flex flex-col items-center text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-success-tint text-success">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <h2 className="mt-3 text-base font-bold text-ink">{t.twoWayConsent.receiptTitle}</h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                {t.twoWayConsent.receiptSub}
              </p>
            </div>

            {lead.consents.dpdpReceipt ? (
              <div className="rounded-xl border border-border bg-surface-subtle p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-muted">{t.twoWayConsent.receiptIdLabel}</span>
                  <span className="font-mono font-bold text-ink">
                    {lead.consents.dpdpReceipt.consentId}
                  </span>
                </div>
                {session.webhookEventId ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-ink-muted">Signzy Webhook</span>
                    <span className="font-mono text-[11px] font-semibold text-success">
                      {session.webhookEventId}
                    </span>
                  </div>
                ) : null}
              </div>
            ) : null}

            {app?.kyc.digiLockerDocs && app.kyc.digiLockerDocs.length > 0 ? (
              <div className="space-y-1.5">
                {app.kyc.digiLockerDocs.map((doc) => (
                  <div
                    key={doc.docType}
                    className="flex items-center justify-between rounded-xl border border-border bg-surface px-3 py-2 text-xs"
                  >
                    <span className="font-semibold text-ink">{doc.title}</span>
                    <span className="font-mono text-[11px] text-success">
                      {doc.docNumberMasked}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="space-y-2">
              <Link
                href={officerBackHref}
                className="flex min-h-[48px] w-full items-center justify-center rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm hover:bg-brand-dark"
              >
                {t.twoWayConsent.backToOfficerDemo}
              </Link>
              <button
                type="button"
                onClick={() => setStep("digilocker")}
                className="flex min-h-[44px] w-full items-center justify-center rounded-xl border border-border bg-surface px-4 text-xs font-semibold text-brand hover:bg-brand-tint/30"
              >
                {t.twoWayConsent.addMoreDocs}
              </button>
            </div>
          </section>
        ) : null}
      </main>
    </div>
  );
}
