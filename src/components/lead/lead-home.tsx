"use client"

import { ArrowRight, Building2, ShieldCheck, WifiOff, Zap } from "lucide-react"
import { motion } from "motion/react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useHasMounted } from "@/hooks/use-has-mounted"
import { DEFAULT_BRANCH, OFFICER } from "@/lib/lead-config"
import {
  formatCustomerFullName,
  formatInr,
  getGreeting,
} from "@/lib/lead-validation"
import { CARD_REVEAL_PROPS, TAP_FEEDBACK_PROPS } from "@/lib/motion"
import type { LeadMode, LeadState } from "@/lib/lead-types"

interface LeadHomeProps {
  savedDraft: LeadState | null
  savedQuickLead: LeadState | null
  isOffline: boolean
  onStartFlow: (mode: LeadMode) => void
  onResumeDraft: () => void
  onDiscardDraft: () => void
  onUpgradeQuickLead: (lead: LeadState) => void
}

export function LeadHome({
  savedDraft,
  savedQuickLead,
  isOffline,
  onStartFlow,
  onResumeDraft,
  onDiscardDraft,
  onUpgradeQuickLead,
}: LeadHomeProps) {
  const hasMounted = useHasMounted()
  const greeting = hasMounted ? getGreeting() : "Welcome"

  const draftName =
    savedDraft &&
    (savedDraft.customerType === "Non-Individual" && savedDraft.entityName.trim()
      ? savedDraft.entityName.trim()
      : formatCustomerFullName(
          savedDraft.firstName,
          savedDraft.middleName,
          savedDraft.lastName
        ))

  const draftModeLabel =
    savedDraft?.leadMode === "primary" ? "Primary lead" : "Quick lead"

  const quickLeadName =
    savedQuickLead &&
    (savedQuickLead.customerType === "Non-Individual" &&
    savedQuickLead.entityName.trim()
      ? savedQuickLead.entityName.trim()
      : formatCustomerFullName(
          savedQuickLead.firstName,
          savedQuickLead.middleName,
          savedQuickLead.lastName
        ) || "Unnamed customer")

  return (
    <main className="flex flex-1 flex-col overflow-y-auto overscroll-contain px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      {/* App Bar */}
      <div className="mb-5 flex items-center justify-between gap-2">
        <div className="inline-flex min-w-0 items-center gap-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-[10px] border border-transparent bg-primary text-[11px] font-bold tracking-wider text-primary-foreground shadow-[var(--shadow-frost)]">
            MG
          </div>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-semibold tracking-tight text-foreground">
              MGHF Field App
            </p>
            <p className="flex items-center gap-1 truncate text-[12px] text-muted-foreground">
              <Building2 size={12} strokeWidth={2} aria-hidden="true" />
              <span>{DEFAULT_BRANCH.name}</span>
            </p>
          </div>
        </div>

        {isOffline && (
          <Badge variant="warn">
            <WifiOff strokeWidth={2} aria-hidden="true" />
            <span>Offline</span>
          </Badge>
        )}
      </div>

      {/* Hero Greeting */}
      <div className="mb-5">
        <p className="text-[13px] font-medium text-muted-foreground">
          {greeting}, {OFFICER.name}
        </p>
        <h1 className="type-display mt-0.5 text-foreground">
          Start a new lead
        </h1>
      </div>

      {/* Saved Draft Banner */}
      {savedDraft && (
        <motion.div {...CARD_REVEAL_PROPS} className="mb-4">
          <Card className="border-primary/20 bg-[var(--c-surface-strong)] p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <Badge variant="info">Draft</Badge>
                <p className="mt-2 truncate text-[15px] font-semibold text-foreground">
                  {draftName || draftModeLabel}
                </p>
                <p className="truncate text-[13px] text-muted-foreground">
                  {savedDraft.loanProduct || "No loan selected"} ·{" "}
                  {formatInr(savedDraft.amount)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="pill"
                className="-me-2"
                aria-label="Discard draft"
                onClick={onDiscardDraft}
              >
                Discard
              </Button>
            </div>
            <Button
              type="button"
              variant="secondary"
              onClick={onResumeDraft}
              className="mt-2"
            >
              <span>Resume draft</span>
              <ArrowRight data-icon="inline-end" size={18} aria-hidden="true" />
            </Button>
          </Card>
        </motion.div>
      )}

      {/* Mode Cards */}
      <div className="flex flex-col gap-3">
        <motion.button
          type="button"
          onClick={() => onStartFlow("quick")}
          {...TAP_FEEDBACK_PROPS}
          className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-transparent bg-primary text-primary-foreground shadow-[var(--shadow-frost-strong)] transition-opacity hover:opacity-95 p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <Zap size={24} strokeWidth={2} aria-hidden="true" className="shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-[18px] font-bold tracking-tight">Quick lead</span>
            <span className="block text-[13px] opacity-75">Basic details now, KYC later</span>
          </span>
          <ArrowRight
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className="shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
          />
        </motion.button>

        <motion.button
          type="button"
          onClick={() => onStartFlow("primary")}
          {...TAP_FEEDBACK_PROPS}
          className="group flex w-full cursor-pointer items-center gap-3 rounded-xl border border-transparent bg-card text-foreground shadow-[var(--shadow-frost)] backdrop-blur-2xl backdrop-saturate-150 transition-shadow hover:shadow-[var(--shadow-frost-hover)] p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ShieldCheck size={24} strokeWidth={2} aria-hidden="true" className="shrink-0" />
          <span className="min-w-0 flex-1">
            <span className="block text-[18px] font-bold tracking-tight">Primary lead</span>
            <span className="block text-[13px] opacity-75">Full details with KYC</span>
          </span>
          <ArrowRight
            size={20}
            strokeWidth={2}
            aria-hidden="true"
            className="shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
          />
        </motion.button>
      </div>

      {/* Recent Quick Lead Upgrade Path */}
      {savedQuickLead && (
        <motion.div {...CARD_REVEAL_PROPS} className="mt-4">
          <Card className="p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="warn">KYC pending</Badge>
                  <span className="text-[12px] font-medium text-muted-foreground tabular-nums">
                    {savedQuickLead.leadId}
                  </span>
                </div>
                <p className="mt-2 truncate text-[15px] font-semibold text-foreground">
                  {quickLeadName}
                </p>
                <p className="truncate text-[13px] text-muted-foreground">
                  {formatInr(savedQuickLead.amount)} · {savedQuickLead.loanProduct}
                </p>
              </div>
            </div>

            <Button
              type="button"
              variant="secondary"
              onClick={() => onUpgradeQuickLead(savedQuickLead)}
              className="mt-1"
            >
              <span>Complete KYC</span>
              <ArrowRight data-icon="inline-end" size={18} aria-hidden="true" />
            </Button>
          </Card>
        </motion.div>
      )}
    </main>
  )
}
