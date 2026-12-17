"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "@/components/ui/toast"
import { hasEnteredDraftData, redactForStorage } from "@/lib/lead-validation"
import type { LeadState } from "@/lib/lead-types"

const STORAGE_KEY = "mghf-lead-draft-v2"
const QUICK_LEAD_KEY = "mghf-last-quick-lead-v1"

function isValidStoredLead(value: unknown): value is LeadState {
  if (!value || typeof value !== "object") return false
  const candidate = value as Partial<LeadState>
  return (
    (candidate.leadMode === "quick" || candidate.leadMode === "primary") &&
    typeof candidate.loanProduct === "string" &&
    Boolean(candidate.presentAddress) &&
    Boolean(candidate.permanentAddress)
  )
}

/**
 * Persists in-progress drafts (`mghf-lead-draft-v2`) and the latest submitted
 * Quick Lead (`mghf-last-quick-lead-v1`) in localStorage for resume and upgrade flows.
 */
export function useLeadDraft() {
  const [savedDraft, setSavedDraft] = useState<LeadState | null>(null)
  const [savedQuickLead, setSavedQuickLead] = useState<LeadState | null>(null)
  const [hydrated, setHydrated] = useState(false)
  const notifiedOnceRef = useRef(false)

  useEffect(() => {
    try {
      const rawDraft = window.localStorage.getItem(STORAGE_KEY)
      if (rawDraft) {
        const parsed = JSON.parse(rawDraft)
        if (isValidStoredLead(parsed) && !parsed.done) {
          setSavedDraft(parsed)
        }
      }

      const rawQuick = window.localStorage.getItem(QUICK_LEAD_KEY)
      if (rawQuick) {
        const parsedQuick = JSON.parse(rawQuick)
        if (
          isValidStoredLead(parsedQuick) &&
          parsedQuick.leadMode === "quick" &&
          parsedQuick.done
        ) {
          setSavedQuickLead(parsedQuick)
        }
      }
    } catch {
      // Ignore corrupt storage entries and start clean
    } finally {
      setHydrated(true)
    }
  }, [])

  const saveDraft = useCallback((state: LeadState) => {
    if (!state.leadMode || state.done || !hasEnteredDraftData(state)) return
    try {
      const safe = redactForStorage(state)
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(safe))
      setSavedDraft(safe)
      if (!notifiedOnceRef.current) {
        notifiedOnceRef.current = true
        toast.add({ title: "Draft saved" })
      }
    } catch {
      // Storage unavailable (private browsing or quota full)
    }
  }, [])

  const clearDraft = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Ignore storage errors
    }
    notifiedOnceRef.current = false
    setSavedDraft(null)
  }, [])

  const saveQuickLead = useCallback((lead: LeadState) => {
    if (lead.leadMode !== "quick") return
    try {
      const safe = redactForStorage(lead)
      window.localStorage.setItem(QUICK_LEAD_KEY, JSON.stringify(safe))
      setSavedQuickLead(safe)
    } catch {
      // Storage unavailable
    }
  }, [])

  const clearQuickLead = useCallback(() => {
    try {
      window.localStorage.removeItem(QUICK_LEAD_KEY)
    } catch {
      // Ignore storage errors
    }
    setSavedQuickLead(null)
  }, [])

  return {
    hydrated,
    savedDraft,
    savedQuickLead,
    saveDraft,
    clearDraft,
    saveQuickLead,
    clearQuickLead,
  }
}
