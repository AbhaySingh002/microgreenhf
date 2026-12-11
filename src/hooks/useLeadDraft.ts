"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createInitialLeadDraft } from "@/lib/leadCatalog";
import type { LeadDraftState } from "@/types/los";

const LEAD_DRAFT_STORAGE_KEY = "mghf-lead-draft-v1";

function formatSavedTime(date = new Date()): string {
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

function isMeaningfulDraft(draft: LeadDraftState): boolean {
  return Boolean(
    draft.firstName.trim() ||
      draft.lastName.trim() ||
      draft.phone.trim() ||
      draft.currentAddress.trim() ||
      draft.dncConsentLog ||
      draft.ocrPrefill ||
      draft.coApplicants.length > 0
  );
}

/**
 * Resilient local auto-save hook for Stage 1 Lead Intake.
 * Debounces writes on every edit and supports instant Save & Pause across offline drops.
 */
export function useLeadDraft() {
  const [draft, setDraft] = useState<LeadDraftState>(() => createInitialLeadDraft());
  const [hydrated, setHydrated] = useState(false);
  const [resumedBanner, setResumedBanner] = useState(false);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(LEAD_DRAFT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<LeadDraftState>;
        const merged = { ...createInitialLeadDraft(), ...parsed };
        if (isMeaningfulDraft(merged)) {
          setDraft(merged);
          setResumedBanner(true);
        }
      }
    } catch {
      // Fall back to fresh draft
    } finally {
      setHydrated(true);
    }
  }, []);

  // Background debounced local auto-save (150ms)
  useEffect(() => {
    if (!hydrated) return;
    if (!isMeaningfulDraft(draft)) return;
    const timer = window.setTimeout(() => {
      try {
        const stamped = { ...draft, lastSavedAt: draft.lastSavedAt ?? formatSavedTime() };
        window.localStorage.setItem(LEAD_DRAFT_STORAGE_KEY, JSON.stringify(stamped));
      } catch {
        // Ignore quota errors
      }
    }, 150);
    return () => window.clearTimeout(timer);
  }, [draft, hydrated]);

  const updateDraft = useCallback(
    (updater: Partial<LeadDraftState> | ((prev: LeadDraftState) => LeadDraftState)) => {
      setDraft((prev) => {
        const nextBase =
          typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
        return { ...nextBase, lastSavedAt: formatSavedTime() };
      });
    },
    []
  );

  const saveAndFlushNow = useCallback(() => {
    try {
      const next = { ...draftRef.current, lastSavedAt: formatSavedTime() };
      draftRef.current = next;
      setDraft(next);
      window.localStorage.setItem(LEAD_DRAFT_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const discardDraft = useCallback(() => {
    const fresh = createInitialLeadDraft();
    setDraft(fresh);
    setResumedBanner(false);
    try {
      window.localStorage.removeItem(LEAD_DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  return {
    draft,
    hydrated,
    resumedBanner,
    dismissResumedBanner: () => setResumedBanner(false),
    updateDraft,
    saveAndFlushNow,
    discardDraft,
  };
}
