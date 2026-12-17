"use client"

import * as React from "react"
import { flushSync } from "react-dom"
import { DraftSheet, type DraftSheetMode } from "@/components/lead/draft-sheet"
import { LeadDone } from "@/components/lead/lead-done"
import { LeadHome } from "@/components/lead/lead-home"
import { MobileShell } from "@/components/lead/mobile-shell"
import { StepAddress } from "@/components/lead/step-address"
import { StepCrmSource } from "@/components/lead/step-crm-source"
import { StepCustomer } from "@/components/lead/step-customer"
import { StepKyc } from "@/components/lead/step-kyc"
import { StepLoanEntity } from "@/components/lead/step-loan-entity"
import { StepPhoto } from "@/components/lead/step-photo"
import { StepQuickIdentityAddress } from "@/components/lead/step-quick-identity-address"
import { StepReview } from "@/components/lead/step-review"
import { WizardChrome } from "@/components/lead/wizard-chrome"
import { useLeadDraft } from "@/hooks/use-lead-draft"
import {
  FLOWS,
  STEP_META,
  createInitialLeadState,
  generateMockLeadId,
  upgradeQuickLeadToPrimary,
} from "@/lib/lead-config"
import {
  calculateDistanceFromBranchKm,
  firstOpenStepIndex,
  getStepErrors,
  hasEnteredDraftData,
  isStepValid,
} from "@/lib/lead-validation"
import type { LeadMode, LeadState, StepId } from "@/lib/lead-types"

export default function HomePage() {
  const [state, setState] = React.useState<LeadState>(() =>
    createInitialLeadState(null)
  )
  const [isOffline, setIsOffline] = React.useState(false)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [showStepErrors, setShowStepErrors] = React.useState(false)
  const [editingFromReview, setEditingFromReview] = React.useState(false)
  const [draftSheetOpen, setDraftSheetOpen] = React.useState(false)
  const [draftSheetMode, setDraftSheetMode] =
    React.useState<DraftSheetMode>("leave")

  const {
    savedDraft,
    savedQuickLead,
    saveDraft,
    clearDraft,
    saveQuickLead,
    clearQuickLead,
  } = useLeadDraft()

  React.useEffect(() => {
    const syncNetwork = () => {
      if (typeof navigator !== "undefined") {
        setIsOffline(!navigator.onLine)
      }
    }
    syncNetwork()
    window.addEventListener("online", syncNetwork)
    window.addEventListener("offline", syncNetwork)
    return () => {
      window.removeEventListener("online", syncNetwork)
      window.removeEventListener("offline", syncNetwork)
    }
  }, [])

  React.useEffect(() => {
    if (!state.leadMode) {
      document.title = "MGHF Field App"
    } else if (state.done) {
      document.title = "Lead created – MGHF Field App"
    }
  }, [state.done, state.leadMode])

  React.useEffect(() => saveDraft(state), [saveDraft, state])

  const updateState = React.useCallback((patch: Partial<LeadState>) => {
    setState((prev) => ({ ...prev, ...patch }))
  }, [])

  const handleStartFlow = (mode: LeadMode) => {
    setShowStepErrors(false)
    setState(createInitialLeadState(mode))
  }

  const handleResumeDraft = () => {
    if (!savedDraft) return
    setShowStepErrors(false)
    const draft = {
      ...createInitialLeadState(savedDraft.leadMode),
      ...savedDraft,
    }
    // ID details are not stored with drafts, so reopen at the first gap
    const firstOpen = draft.leadMode
      ? firstOpenStepIndex(FLOWS[draft.leadMode], draft)
      : 0
    setState({ ...draft, stepIndex: Math.min(draft.stepIndex, firstOpen) })
  }

  const handleUpgradeLead = (quickLead: LeadState) => {
    setShowStepErrors(false)
    const upgraded = upgradeQuickLeadToPrimary({
      ...createInitialLeadState("quick"),
      ...quickLead,
    })
    setState({
      ...upgraded,
      stepIndex: firstOpenStepIndex(FLOWS.primary, upgraded),
    })
  }

  const handleBack = () => {
    if (!state.leadMode) return
    setShowStepErrors(false)
    if (editingFromReview) {
      setEditingFromReview(false)
      updateState({ stepIndex: FLOWS[state.leadMode].length - 1 })
      return
    }
    if (state.stepIndex > 0) {
      updateState({ stepIndex: state.stepIndex - 1 })
      return
    }
    if (hasEnteredDraftData(state)) {
      setDraftSheetMode("leave")
      setDraftSheetOpen(true)
      return
    }
    setState(createInitialLeadState(null))
  }

  const handleContinue = () => {
    if (!state.leadMode || isSubmitting) return
    const steps = FLOWS[state.leadMode]
    const currentStepId = steps[state.stepIndex]
    if (!currentStepId) return

    if (!isStepValid(currentStepId, state)) {
      // Render the errors now, so the first invalid field can take focus below
      flushSync(() => setShowStepErrors(true))
      const firstOpen = firstOpenStepIndex(steps, state)
      if (currentStepId === "review" && firstOpen < state.stepIndex) {
        // Open the earlier step that needs fixing
        setEditingFromReview(true)
        updateState({ stepIndex: firstOpen })
        return
      }
      document
        .querySelector<HTMLElement>(
          '[aria-invalid="true"], [data-step-error-focus="true"]'
        )
        ?.focus()
      return
    }

    setShowStepErrors(false)

    if (editingFromReview) {
      setEditingFromReview(false)
      updateState({
        stepIndex: steps.length - 1,
        distanceKm: calculateDistanceFromBranchKm(state),
      })
      return
    }

    // Advance intermediate steps
    if (state.stepIndex < steps.length - 1) {
      setState((prev) => {
        const nextStepIndex = prev.stepIndex + 1
        const next: LeadState = { ...prev, stepIndex: nextStepIndex }
        if (prev.leadMode === "primary" && steps[nextStepIndex] === "crm") {
          next.distanceKm = calculateDistanceFromBranchKm(next)
        }
        return next
      })
      return
    }

    // Final submission simulation
    setIsSubmitting(true)
    window.setTimeout(() => {
      setIsSubmitting(false)
      const isQuick = state.leadMode === "quick"
      const completed: LeadState = {
        ...state,
        done: true,
        leadId: state.leadId || generateMockLeadId(),
        status: isQuick
          ? "Quick - Pending KYC/OTP"
          : "Primary - Ready for Application",
        distanceKm: isQuick
          ? null
          : state.distanceKm ?? calculateDistanceFromBranchKm(state),
      }
      clearDraft()
      if (isQuick) {
        saveQuickLead(completed)
      } else if (
        savedQuickLead &&
        state.upgradedFromLeadId === savedQuickLead.leadId
      ) {
        clearQuickLead()
      }
      setState(completed)
    }, 350)
  }

  const handleJumpToStep = (targetStepId: StepId) => {
    if (!state.leadMode) return
    const idx = FLOWS[state.leadMode].indexOf(targetStepId)
    if (idx === -1) return
    setShowStepErrors(false)
    setEditingFromReview(true)
    updateState({ stepIndex: idx, detailsConfirmed: false })
  }

  const handleKeepDraft = () => {
    saveDraft(state)
    setDraftSheetOpen(false)
    setState(createInitialLeadState(null))
  }

  const handleDiscardDraft = () => {
    clearDraft()
    setDraftSheetOpen(false)
    setState(createInitialLeadState(null))
  }

  // Launcher screen
  if (!state.leadMode) {
    return (
      <MobileShell>
        <LeadHome
          savedDraft={savedDraft}
          savedQuickLead={savedQuickLead}
          isOffline={isOffline}
          onStartFlow={handleStartFlow}
          onResumeDraft={handleResumeDraft}
          onDiscardDraft={() => {
            setDraftSheetMode("discard")
            setDraftSheetOpen(true)
          }}
          onUpgradeQuickLead={handleUpgradeLead}
        />
        <DraftSheet
          open={draftSheetOpen}
          mode={draftSheetMode}
          onOpenChange={setDraftSheetOpen}
          onKeepDraft={handleKeepDraft}
          onDiscardDraft={handleDiscardDraft}
        />
      </MobileShell>
    )
  }

  // Completion screen
  if (state.done) {
    return (
      <MobileShell>
        <LeadDone
          state={state}
          isOffline={isOffline}
          onUpgradeToPrimary={() => handleUpgradeLead(state)}
          onStartAnother={() => setState(createInitialLeadState(null))}
        />
      </MobileShell>
    )
  }

  // Active Wizard Step
  const steps = FLOWS[state.leadMode]
  const currentStepId = steps[state.stepIndex] ?? steps[0]
  const meta = STEP_META[currentStepId]
  const isFinalStep = state.stepIndex === steps.length - 1
  const ctaLabel = editingFromReview
    ? "Save changes"
    : isFinalStep
      ? "Create lead"
      : "Continue"

  const stepErrors = getStepErrors(currentStepId, state)

  return (
    <MobileShell>
      <WizardChrome
        stepId={currentStepId}
        stepIndex={state.stepIndex}
        totalSteps={steps.length}
        title={meta.title}
        helper={meta.helper}
        ctaLabel={ctaLabel}
        isSubmitting={isSubmitting}
        isOffline={isOffline}
        onBack={handleBack}
        onContinue={handleContinue}
      >
        {currentStepId === "loan" && (
          <StepLoanEntity
            state={state}
            errors={stepErrors}
            showErrors={showStepErrors}
            onPatch={updateState}
          />
        )}

        {currentStepId === "quick_identity_address" && (
          <StepQuickIdentityAddress
            state={state}
            errors={stepErrors}
            showErrors={showStepErrors}
            onPatch={updateState}
          />
        )}

        {currentStepId === "kyc" && (
          <StepKyc
            state={state}
            errors={stepErrors}
            showErrors={showStepErrors}
            onPatch={updateState}
          />
        )}

        {currentStepId === "address" && (
          <StepAddress
            state={state}
            errors={stepErrors}
            showErrors={showStepErrors}
            onPatch={updateState}
          />
        )}

        {currentStepId === "phone" && (
          <StepCustomer
            state={state}
            errors={stepErrors}
            showErrors={showStepErrors}
            onPatch={updateState}
          />
        )}

        {currentStepId === "photo" && (
          <StepPhoto
            state={state}
            errors={stepErrors}
            showErrors={showStepErrors}
            onPatch={updateState}
          />
        )}

        {currentStepId === "crm" && (
          <StepCrmSource
            state={state}
            errors={stepErrors}
            showErrors={showStepErrors}
            onPatch={updateState}
          />
        )}

        {currentStepId === "review" && (
          <StepReview
            state={state}
            errors={stepErrors}
            showErrors={showStepErrors}
            onPatch={updateState}
            onJumpToStep={handleJumpToStep}
          />
        )}
      </WizardChrome>

      <DraftSheet
        open={draftSheetOpen}
        mode={draftSheetMode}
        onOpenChange={setDraftSheetOpen}
        onKeepDraft={handleKeepDraft}
        onDiscardDraft={handleDiscardDraft}
      />
    </MobileShell>
  )
}
