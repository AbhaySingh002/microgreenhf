"use client"

import * as React from "react"
import {
  AlertTriangle,
  Link2,
  MessageSquareText,
  ShieldCheck,
} from "lucide-react"
import { ConsentCheck } from "@/components/lead/check-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp"
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { DEMO_OTP_CODE, OTP_RESEND_SECONDS } from "@/lib/lead-config"
import { CONSENT_LANGUAGES, CONSENT_TEXT } from "@/lib/consent"
import { formatPhoneDisplay, lookupDedupeLead } from "@/lib/lead-validation"
import type {
  ConsentLanguage,
  LeadState,
  LeadValidationErrors,
  VerifyMode,
} from "@/lib/lead-types"

interface StepCustomerProps {
  state: LeadState
  errors: LeadValidationErrors
  showErrors: boolean
  onPatch: (patch: Partial<LeadState>) => void
}

export function StepCustomer({
  state,
  errors,
  showErrors,
  onPatch,
}: StepCustomerProps) {
  const [resendSeconds, setResendSeconds] = React.useState(0)
  const [otpError, setOtpError] = React.useState("")
  const [askConsent, setAskConsent] = React.useState(false)

  const validPhone = /^[6-9]\d{9}$/.test(state.phone)
  const isVerified = state.verifyStatus === "verified"

  const showPhoneErr = showErrors && Boolean(errors.phone)
  const consentError =
    showErrors || askConsent ? errors.consentEnquiry : undefined
  // One problem at a time: consent comes before verification
  const showVerifyErr =
    showErrors && !errors.consentEnquiry && Boolean(errors.phoneVerify)

  /** Nothing is sent to the customer until they have agreed. */
  const hasConsent = () => {
    if (state.consents.enquiry) return true
    setAskConsent(true)
    document.getElementById("consent-enquiry")?.focus()
    return false
  }

  React.useEffect(() => {
    if (resendSeconds <= 0) return
    const timer = window.setInterval(() => {
      setResendSeconds((prev) => (prev <= 1 ? 0 : prev - 1))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [resendSeconds])

  const handlePhoneChange = (raw: string) => {
    const clean = raw.replace(/\D/g, "").slice(0, 10)
    const match = clean.length === 10 ? lookupDedupeLead(clean) : null
    const changed = clean !== state.phone

    setOtpError("")
    if (changed) {
      setResendSeconds(0)
    }

    onPatch({
      phone: clean,
      dedupeMatch: match,
      verifyStatus: changed ? "idle" : state.verifyStatus,
      otpCode: changed ? "" : state.otpCode,
      consentCapturedAt: changed ? "" : state.consentCapturedAt,
    })
  }

  const handleModeChange = (vals: string[]) => {
    const next = vals[0] as VerifyMode | undefined
    if (!next || next === state.verifyMode || isVerified) return
    setOtpError("")
    onPatch({
      verifyMode: next,
      verifyStatus: "idle",
      otpCode: "",
    })
  }

  const handleSendOtp = () => {
    if (!validPhone || !hasConsent()) return
    setOtpError("")
    onPatch({
      verifyMode: "otp",
      verifyStatus: "sending",
      otpCode: "",
    })
    window.setTimeout(() => {
      onPatch({
        verifyMode: "otp",
        verifyStatus: "sent",
        otpCode: "",
      })
      setResendSeconds(OTP_RESEND_SECONDS)
    }, 350)
  }

  const verifyOtpCode = (code: string) => {
    if (code === DEMO_OTP_CODE) {
      setOtpError("")
      onPatch({
        verifyMode: "otp",
        verifyStatus: "verified",
        otpCode: code,
        consentCapturedAt: new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      })
      return
    }
    setOtpError("That code doesn't match. Check the SMS and try again.")
    onPatch({ verifyStatus: "sent" })
  }

  const handleOtpChange = (val: string) => {
    const digits = val.replace(/\D/g, "").slice(0, 6)
    setOtpError("")
    onPatch({ otpCode: digits })
    if (digits.length === 6) {
      verifyOtpCode(digits)
    }
  }

  const handleSendConsentLink = () => {
    if (!validPhone || !hasConsent()) return
    setOtpError("")
    onPatch({
      verifyMode: "consent_link",
      verifyStatus: "sending",
    })
    window.setTimeout(() => {
      onPatch({
        verifyMode: "consent_link",
        verifyStatus: "sent",
      })
    }, 350)
  }

  // shortcut: always approves, replace with the consent status API when it exists
  const handleCheckConsent = () => {
    onPatch({
      verifyMode: "consent_link",
      verifyStatus: "verified",
      consentCapturedAt: new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    })
  }

  return (
    <FieldSet>
      <FieldLegend className="sr-only">
        Mobile and consent
      </FieldLegend>

      <FieldGroup>
        {/* Mobile Number Input */}
        <Card className="gap-3 p-4">
          <Field>
            <FieldLabel htmlFor="lead-mobile-number">
              Mobile number
            </FieldLabel>

            <InputGroup>
              <InputGroupAddon
                align="inline-start"
                className="font-semibold text-foreground"
              >
                +91
              </InputGroupAddon>
              <InputGroupInput
                id="lead-mobile-number"
                name="mobile"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                maxLength={10}
                placeholder="10-digit mobile number"
                value={state.phone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                aria-required
                aria-invalid={showPhoneErr || undefined}
                aria-describedby={showPhoneErr ? "mobile-error" : undefined}
                className="text-[17px] font-semibold tracking-wide tabular-nums"
              />
            </InputGroup>

            {showPhoneErr && (
              <FieldError id="mobile-error">{errors.phone}</FieldError>
            )}
          </Field>

          {/* Silent Lead Dedupe Banner */}
          <div role="status" aria-live="polite" className="empty:-mt-3">
            {state.dedupeMatch && (
              <Alert variant="warn" role={undefined} className="py-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle
                    size={16}
                    strokeWidth={2}
                    aria-hidden="true"
                    className="mt-0.5 shrink-0"
                  />
                  <div className="min-w-0">
                    <AlertTitle>
                      This number already has a lead
                    </AlertTitle>
                    <AlertDescription>
                      {state.dedupeMatch.customerName},{" "}
                      {state.dedupeMatch.leadId}. You can still continue.
                    </AlertDescription>
                  </div>
                </div>
              </Alert>
            )}
          </div>
        </Card>

        {validPhone && (
          <Card className="gap-3 p-4">
            <div>
              <h2 className="text-[16px] font-semibold text-foreground">
                Customer consent
              </h2>
              <p className="text-[13px] text-muted-foreground">
                Show or read this to the customer.
              </p>
            </div>

            {!isVerified && (
              <ToggleGroup
                variant="segment"
                value={[state.consentLanguage]}
                onValueChange={(vals) => {
                  const next = vals[0] as ConsentLanguage | undefined
                  // Consent counts only for the wording the customer saw
                  if (next) onPatch({ consentLanguage: next, consents: {} })
                }}
                aria-label="Customer's language"
              >
                {CONSENT_LANGUAGES.map(({ value, label }) => (
                  <ToggleGroupItem
                    key={value}
                    value={value}
                    lang={value}
                    className="min-h-[42px] flex-1"
                  >
                    {label}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
            )}

            <div className="flex flex-col gap-2">
              <ConsentCheck
                state={state}
                purpose="enquiry"
                disabled={isVerified}
                error={consentError}
                onPatch={onPatch}
              />
              <ConsentCheck
                state={state}
                purpose="credit_report"
                optional
                disabled={isVerified}
                onPatch={onPatch}
              />
            </div>

            <p
              lang={state.consentLanguage}
              className="text-[13px] leading-snug text-muted-foreground"
            >
              {CONSENT_TEXT[state.consentLanguage].rights}
            </p>
          </Card>
        )}

        {/* Verification, once the number is complete */}
        {validPhone && (
          <Card className="gap-3.5 p-4">
            <h2 className="text-[16px] font-semibold text-foreground">
              {isVerified ? "Verified" : "How do you want to verify?"}
            </h2>

            {!isVerified && (
              <ToggleGroup
                variant="segment"
                value={[state.verifyMode]}
                onValueChange={handleModeChange}
                aria-label="Phone verification method"
              >
                <ToggleGroupItem
                  value="otp"
                  className="min-h-[42px] flex-1 gap-1.5 text-[13px]"
                >
                  <MessageSquareText size={15} strokeWidth={2} aria-hidden="true" />
                  <span>OTP</span>
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="consent_link"
                  className="min-h-[42px] flex-1 gap-1.5 text-[13px]"
                >
                  <Link2 size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Consent link</span>
                </ToggleGroupItem>
              </ToggleGroup>
            )}

            {/* Path 1 — OTP */}
            {!isVerified && state.verifyMode === "otp" && (
              <div className="flex flex-col gap-3">
                {state.verifyStatus === "idle" ||
                state.verifyStatus === "sending" ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!validPhone || state.verifyStatus === "sending"}
                    data-step-error-focus={showVerifyErr ? "true" : undefined}
                    onClick={handleSendOtp}
                  >
                    {state.verifyStatus === "sending" ? (
                      <>
                        <Spinner data-icon="inline-start" aria-hidden="true" />
                        <span>Sending OTP…</span>
                      </>
                    ) : (
                      <span>Send OTP</span>
                    )}
                  </Button>
                ) : (
                  <>
                    <p className="text-[13px] text-muted-foreground tabular-nums">
                      Sent to {formatPhoneDisplay(state.phone)}
                    </p>

                    <Field>
                      <FieldLabel htmlFor="phone-otp-input">
                        6-digit OTP
                      </FieldLabel>
                      <InputOTP
                        id="phone-otp-input"
                        maxLength={6}
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        value={state.otpCode}
                        onChange={handleOtpChange}
                        aria-required
                        aria-invalid={Boolean(otpError) || showVerifyErr || undefined}
                        aria-describedby={
                          otpError
                            ? "phone-otp-error"
                            : showVerifyErr
                              ? "phone-verify-error"
                              : undefined
                        }
                      >
                        <InputOTPGroup>
                          {Array.from({ length: 6 }, (_, idx) => (
                            <InputOTPSlot key={idx} index={idx} />
                          ))}
                        </InputOTPGroup>
                      </InputOTP>
                      {otpError && (
                        <FieldError id="phone-otp-error">{otpError}</FieldError>
                      )}
                    </Field>

                    <button
                      type="button"
                      disabled={resendSeconds > 0}
                      onClick={handleSendOtp}
                      aria-live="off"
                      className="min-h-[44px] cursor-pointer self-start text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {resendSeconds > 0
                        ? `Resend OTP in ${resendSeconds}s`
                        : "Resend OTP"}
                    </button>
                  </>
                )}
              </div>
            )}

            {/* Path 2 — Consent link */}
            {!isVerified && state.verifyMode === "consent_link" && (
              <div className="flex flex-col gap-3">
                {state.verifyStatus === "idle" ||
                state.verifyStatus === "sending" ? (
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!validPhone || state.verifyStatus === "sending"}
                    data-step-error-focus={showVerifyErr ? "true" : undefined}
                    onClick={handleSendConsentLink}
                  >
                    {state.verifyStatus === "sending" ? (
                      <>
                        <Spinner data-icon="inline-start" aria-hidden="true" />
                        <span>Sending link…</span>
                      </>
                    ) : (
                      <span>Send link</span>
                    )}
                  </Button>
                ) : (
                  <div className="flex flex-col gap-2.5">
                    <p className="text-[13px] text-muted-foreground tabular-nums">
                      Link sent to {formatPhoneDisplay(state.phone)}. Waiting for
                      the customer.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={handleCheckConsent}
                        className="flex-1"
                      >
                        Check status
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="pill"
                        onClick={handleSendConsentLink}
                      >
                        Resend link
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Verified Banner */}
            {isVerified && (
              <div className="flex items-center justify-between gap-2 rounded-sm border border-border bg-secondary/50 px-3.5 py-2.5 text-[13px]">
                <span className="flex items-center gap-2 font-medium text-foreground">
                  <ShieldCheck size={16} strokeWidth={2} aria-hidden="true" />
                  {state.verifyMode === "otp" ? "By OTP" : "By consent link"}
                  {state.consentCapturedAt ? ` at ${state.consentCapturedAt}` : ""}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="pill"
                  onClick={() =>
                    onPatch({
                      verifyStatus: "idle",
                      otpCode: "",
                      consentCapturedAt: "",
                    })
                  }
                >
                  Change
                </Button>
              </div>
            )}

            {showVerifyErr && (
              <FieldError id="phone-verify-error">
                {errors.phoneVerify}
              </FieldError>
            )}
          </Card>
        )}
      </FieldGroup>
    </FieldSet>
  )
}
