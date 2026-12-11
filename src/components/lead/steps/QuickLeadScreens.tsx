"use client";

import { useMemo, useState } from "react";
import { AlertCircle, Building2, UserCheck } from "lucide-react";
import { LoanProductSelector } from "@/components/lead/steps/LoanProductSelector";
import { MobileConsentSection } from "@/components/lead/steps/MobileConsentSection";
import { OptionCard } from "@/components/ui/OptionCard";
import {
  SmoothSelectSheet,
  type SmoothSelectOption,
} from "@/components/ui/SmoothSelectSheet";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import {
  BRANCH_OFFICERS,
  CHANNEL_PARTNERS,
  SOURCING_CHANNELS,
  splitSingleFullName,
  type SourcingChannelId,
} from "@/lib/leadCatalog";
import type { BranchOfficer, Lead, LeadDraftState } from "@/types/los";

/* ==================== S1: CUSTOMER NAME, MOBILE (+ DEDUPE) & CONSENT ==================== */
export function ScreenS1CustomerMobile({
  draft,
  leads,
  onPatch,
  onAutoAdvance,
}: {
  draft: LeadDraftState;
  leads: Lead[];
  onPatch: (patch: Partial<LeadDraftState>) => void;
  onAutoAdvance: (nextDraft: LeadDraftState) => void;
}) {
  const { t } = useTranslation();
  const [nameTouched, setNameTouched] = useState(false);

  const singleName = draft.customerNameSingle ?? "";
  const nameValid = singleName.trim().length >= 2;
  const nameErr =
    nameTouched && !nameValid ? "Enter customer full name (at least 2 letters)" : "";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-ink">{t.leadFlows.a1Title}</h1>
        <p className="mt-0.5 text-xs text-ink-muted">
          Captures customer name, mobile dedupe & DNC consent
        </p>
      </div>

      <MobileConsentSection
        idPrefix="s1"
        draft={draft}
        leads={leads}
        onPatch={onPatch}
        canRequestOtp={nameValid}
        onBeforeOtpRequest={() => setNameTouched(true)}
        preserveVerificationMode={false}
        onOtpVerified={onAutoAdvance}
        topFieldSlot={
          <div>
            <label htmlFor="s1-name" className="mb-1.5 block text-sm font-semibold text-ink">
              {t.leadFlows.a1NameLabel} <span className="text-danger">*</span>
            </label>
            <input
              id="s1-name"
              name="customerName"
              type="text"
              autoFocus
              autoComplete="name"
              aria-invalid={Boolean(nameErr)}
              aria-describedby={nameErr ? "s1-name-err" : undefined}
              value={singleName}
              onChange={(e) => {
                const split = splitSingleFullName(e.target.value);
                onPatch({
                  customerNameSingle: e.target.value,
                  firstName: split.firstName,
                  middleName: split.middleName,
                  lastName: split.lastName,
                });
              }}
              onBlur={() => setNameTouched(true)}
              placeholder="e.g. Ramesh Kirana"
              className={cn(
                "min-h-[48px] w-full rounded-xl border bg-surface px-3.5 text-base text-ink transition-colors focus:border-brand",
                nameErr ? "border-danger" : "border-border-strong"
              )}
            />
            {nameErr ? (
              <p
                id="s1-name-err"
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-danger"
              >
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{nameErr}</span>
              </p>
            ) : null}
          </div>
        }
      />
    </div>
  );
}

/* ==================== S2: PRODUCT, PURPOSE, AMOUNT & MANUAL LEAD TYPE ==================== */
export function ScreenS2ProductLeadType({
  draft,
  onPatch,
}: {
  draft: LeadDraftState;
  onPatch: (patch: Partial<LeadDraftState>) => void;
}) {
  const { t } = useTranslation();

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-ink">{t.leadFlows.s2Title}</h1>
        <p className="mt-0.5 text-xs text-ink-muted">
          Choose loan product, purpose, amount & lead readiness
        </p>
      </div>

      <LoanProductSelector
        idPrefix="s2"
        draft={draft}
        onPatch={onPatch}
        showTenurePill={false}
      />
    </div>
  );
}

/* ==================== S3: SOURCING CHANNEL (LAST SCREEN BEFORE ASSIGN / CREATE) ==================== */
export function ScreenS3Sourcing({
  draft,
  onPatch,
}: {
  draft: LeadDraftState;
  onPatch: (patch: Partial<LeadDraftState>) => void;
}) {
  const { t } = useTranslation();

  const selectedChannel = useMemo(
    () =>
      SOURCING_CHANNELS.find((c) => c.id === draft.sourcingChannelId) ??
      SOURCING_CHANNELS[0],
    [draft.sourcingChannelId]
  );

  const channelOptions: SmoothSelectOption<SourcingChannelId>[] = useMemo(
    () =>
      SOURCING_CHANNELS.map((c) => ({
        value: c.id,
        label: c.label,
        subtitle: c.hint,
        badge: c.code,
      })),
    []
  );

  const partnerOptions: SmoothSelectOption[] = useMemo(() => {
    const list =
      draft.sourcingChannelId === "dsa"
        ? CHANNEL_PARTNERS.filter((p) => p.partnerType === "DSA")
        : draft.sourcingChannelId === "connector"
          ? CHANNEL_PARTNERS.filter((p) => p.partnerType === "Connector")
          : CHANNEL_PARTNERS;
    return list.map((p) => ({
      value: p.id,
      label: p.name,
      subtitle: `${p.city} · ${p.activeFiles} active`,
      badge: p.id,
      searchKeywords: `${p.id} ${p.name} ${p.city}`,
    }));
  }, [draft.sourcingChannelId]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-ink">{t.leadFlows.s3Title}</h1>
        <p className="mt-0.5 text-xs text-ink-muted">
          Branch geocode & coordinates are captured silently behind the scenes
        </p>
      </div>

      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <SmoothSelectSheet
          id="s3-source"
          label={t.leadFlows.a2SourceLabel}
          value={draft.sourcingChannelId as SourcingChannelId}
          options={channelOptions}
          onChange={(sourcingChannelId) => onPatch({ sourcingChannelId, partnerId: "" })}
          searchable
          searchPlaceholder={t.leadIntake.searchChannelPlaceholder}
          required
        />

        {selectedChannel.requiresPartner ? (
          <SmoothSelectSheet
            id="s3-partner"
            label={t.leadIntake.partnerLabel}
            placeholder={t.leadIntake.searchPartnerPlaceholder}
            value={draft.partnerId}
            options={partnerOptions}
            onChange={(partnerId) => onPatch({ partnerId })}
            searchable
            searchPlaceholder={t.leadIntake.searchPartnerPlaceholder}
            required
            error={!draft.partnerId ? t.leadIntake.errPartner : undefined}
          />
        ) : null}
      </div>
    </div>
  );
}

/* ==================== A4 (BM ONLY): ASSIGN OFFICER ==================== */
export function ScreenBmAssign({
  draft,
  currentOfficer,
  onPatch,
}: {
  draft: LeadDraftState;
  currentOfficer: BranchOfficer;
  onPatch: (patch: Partial<LeadDraftState>) => void;
}) {
  const { t } = useTranslation();
  const [showInstruction, setShowInstruction] = useState(
    Boolean(draft.assignedInstruction?.trim())
  );

  const otherOfficers = BRANCH_OFFICERS.filter((o) => o.id !== currentOfficer.id);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-ink">{t.leadFlows.a3Question}</h1>
        <p className="mt-0.5 text-xs text-ink-muted">
          Assigned officer receives a task card on Home → Action Today
        </p>
      </div>

      <fieldset className="space-y-2.5">
        <legend className="sr-only">{t.leadFlows.a3Question}</legend>

        <OptionCard
          mode="radio"
          name="assignOfficer"
          value={currentOfficer.id}
          icon={UserCheck}
          title={`${t.leadFlows.a3AssignSelf} (${currentOfficer.name})`}
          description={`${currentOfficer.roleTitle} · ${currentOfficer.beat}`}
          metaRight={`${currentOfficer.activeCount} active`}
          badge="Self"
          badgeTone="brand"
          selected={draft.assignedOfficerId === currentOfficer.id}
          onSelect={() => onPatch({ assignedOfficerId: currentOfficer.id })}
        />

        {otherOfficers.map((officer) => (
          <OptionCard
            key={officer.id}
            mode="radio"
            name="assignOfficer"
            value={officer.id}
            icon={Building2}
            title={officer.name}
            description={`${officer.roleTitle} · ${officer.beat}`}
            metaRight={`${officer.activeCount} active`}
            selected={draft.assignedOfficerId === officer.id}
            onSelect={() => onPatch({ assignedOfficerId: officer.id })}
          />
        ))}
      </fieldset>

      {showInstruction ? (
        <div className="rounded-2xl border border-border bg-surface p-3.5 shadow-xs">
          <label htmlFor="bm-assign-note" className="mb-1.5 block text-xs font-semibold text-ink">
            Officer instruction
          </label>
          <input
            id="bm-assign-note"
            type="text"
            value={draft.assignedInstruction ?? ""}
            onChange={(e) => onPatch({ assignedInstruction: e.target.value })}
            placeholder="e.g. Visit Friday 11 AM, verify kirana stock"
            className="min-h-[46px] w-full rounded-xl border border-border-strong bg-surface px-3 text-base text-ink focus:border-brand"
          />
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setShowInstruction(true)}
          className="min-h-[44px] rounded-xl border border-dashed border-border-strong px-3.5 text-xs font-semibold text-brand hover:bg-brand-tint/30"
        >
          {t.leadFlows.a3AddNote}
        </button>
      )}
    </div>
  );
}
