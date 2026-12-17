"use client"

import { ArrowRight, Check, Share2 } from "lucide-react"
import { motion } from "motion/react"
import { SummaryRows } from "@/components/lead/summary-rows"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  formatCustomerFullName,
  formatDateDisplay,
  formatInr,
  formatPhoneDisplay,
} from "@/lib/lead-validation"
import { buildAcknowledgement } from "@/lib/consent"
import {
  DOCUMENTS_TO_KEEP_READY,
  getLocalDateIso,
  SUPPORT_PHONE,
} from "@/lib/lead-config"
import { toast } from "@/components/ui/toast"
import { CARD_REVEAL_PROPS } from "@/lib/motion"
import type { LeadState } from "@/lib/lead-types"

/** Stable ref callback, so focus moves once when the screen appears. */
const focusOnMount = (el: HTMLElement | null) => el?.focus()

interface LeadDoneProps {
  state: LeadState
  isOffline: boolean
  onUpgradeToPrimary: () => void
  onStartAnother: () => void
}

export function LeadDone({
  state,
  isOffline,
  onUpgradeToPrimary,
  onStartAnother,
}: LeadDoneProps) {
  const isQuick = state.leadMode === "quick"
  const isPhoneVerified = state.verifyStatus === "verified"
  const isConsentSent =
    state.verifyMode === "consent_link" && state.verifyStatus === "sent"
  const displayName =
    state.customerType === "Non-Individual" && state.entityName.trim()
      ? `${state.entityName.trim()} (${
          formatCustomerFullName(
            state.firstName,
            state.middleName,
            state.lastName
          ) || "Signatory"
        })`
      : formatCustomerFullName(
          state.firstName,
          state.middleName,
          state.lastName
        ) || "Customer"

  const handleShare = async () => {
    const text = buildAcknowledgement(state.consentLanguage, {
      leadId: state.leadId,
      date: formatDateDisplay(getLocalDateIso(0)),
      loan: `${state.loanProduct}, ${formatInr(state.amount)}`,
      phone: SUPPORT_PHONE,
    })
    try {
      if (navigator.share) {
        await navigator.share({ text })
      } else {
        await navigator.clipboard.writeText(text)
        toast.add({ title: "Receipt copied" })
      }
    } catch (error) {
      if ((error as DOMException).name === "AbortError") return
      toast.add({ title: "Couldn't share. Try again." })
    }
  }

  return (
    <main className="flex flex-1 flex-col overflow-y-auto overscroll-contain px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {/* Success Hero */}
      <motion.div
        {...CARD_REVEAL_PROPS}
        className="flex flex-col items-center pt-4 pb-5 text-center"
      >
        <div className="mb-3 flex size-16 items-center justify-center rounded-full border border-transparent bg-primary text-primary-foreground shadow-[var(--shadow-frost-strong)]">
          <Check size={30} strokeWidth={2.4} aria-hidden="true" />
        </div>

        <h1
          ref={focusOnMount}
          tabIndex={-1}
          className="type-title text-foreground outline-none"
        >
          Lead created
        </h1>
        <p className="mt-1 text-[16px] font-semibold text-foreground tabular-nums">
          {state.leadId}
        </p>
        <p className="mt-2 text-[14px] text-muted-foreground">
          {isQuick
            ? "Complete KYC to move it forward."
            : "KYC is done. It's ready for an application."}
        </p>
        {!isPhoneVerified && (
          <Badge variant="warn" className="mt-3">
            {isConsentSent ? "Consent pending" : "Mobile not verified"}
          </Badge>
        )}
      </motion.div>

      {/* Summary Card */}
      <Card className="p-4">
        <SummaryRows
          items={[
            { label: "Customer", value: displayName },
            { label: "Product", value: state.loanProduct },
            { label: "Amount", value: formatInr(state.amount) },
            { label: "Mobile", value: formatPhoneDisplay(state.phone) },
            ...(state.followUpDate
              ? [
                  {
                    label: "Follow-up",
                    value: formatDateDisplay(state.followUpDate),
                  },
                ]
              : []),
          ]}
        />
      </Card>

      <Card className="mt-3 gap-2 p-4">
        <h2 className="text-[16px] font-semibold text-foreground">
          Documents to keep ready
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-[14px] text-foreground">
          {DOCUMENTS_TO_KEEP_READY.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <Button
          type="button"
          variant="secondary"
          onClick={handleShare}
          className="mt-1"
        >
          <Share2 data-icon="inline-start" size={18} aria-hidden="true" />
          <span>Send receipt to customer</span>
        </Button>
      </Card>

      {isOffline && (
        <p className="mt-3 text-center text-[13px] text-[var(--c-warn-fg)]">
          You&apos;re offline. This lead hasn&apos;t synced yet.
        </p>
      )}

      {/* Mode-specific Primary CTA */}
      <div className="mt-auto flex flex-col gap-2.5 pt-5">
        {isQuick && (
          <Button type="button" onClick={onUpgradeToPrimary}>
            <span>Complete KYC</span>
            <ArrowRight data-icon="inline-end" size={18} aria-hidden="true" />
          </Button>
        )}

        <Button
          type="button"
          variant={isQuick ? "ghost" : "default"}
          size={isQuick ? "ghost" : "default"}
          onClick={onStartAnother}
        >
          Back to home
        </Button>
      </div>
    </main>
  )
}
