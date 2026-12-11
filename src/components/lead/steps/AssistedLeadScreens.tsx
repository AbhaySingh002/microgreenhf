"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  IdCard,
  Lock,
  Mail,
  Pencil,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";
import { LiveCameraCaptureCard } from "@/components/lead/steps/LiveCameraCapture";
import { LoanProductSelector } from "@/components/lead/steps/LoanProductSelector";
import { MobileConsentSection } from "@/components/lead/steps/MobileConsentSection";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { OptionCard } from "@/components/ui/OptionCard";
import {
  SmoothSelectSheet,
  type SmoothSelectOption,
} from "@/components/ui/SmoothSelectSheet";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import { PHONE_REGEX, PINCODE_REGEX } from "@/lib/formatters";
import { kycGateway } from "@/lib/kycGateway";
import {
  BRANCH_OFFICERS,
  CHANNEL_PARTNERS,
  MGHF_BRANCHES,
  SOURCING_CHANNELS,
  maskAadhaarStrict,
  resolvePincodeIntelligence,
  validateLeadField,
  type SourcingChannelId,
} from "@/lib/leadCatalog";
import type { BranchOfficer, Lead, LeadDraftState } from "@/types/los";

/* ==================== F1: BRANCH & SOURCING CHANNEL ==================== */
export function ScreenF1BranchSourcing({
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

  const branchOptions: SmoothSelectOption[] = useMemo(
    () =>
      MGHF_BRANCHES.map((b, idx) => ({
        value: b.id,
        label: b.name,
        subtitle: b.city,
        badge: idx === 0 ? "GPS Near" : `ID ${b.code}`,
        searchKeywords: `${b.id} ${b.code} ${b.name} ${b.city}`,
      })),
    []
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
        <h1 className="text-lg font-bold text-ink">{t.leadFlows.f1Title}</h1>
        <p className="mt-0.5 text-xs text-ink-muted">
          Branch geocode & coordinates are stored silently
        </p>
      </div>

      {/* Read-only Auto Lead ID preview */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-surface px-4 py-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <IdCard className="h-4.5 w-4.5 text-brand" aria-hidden="true" />
          <span className="text-xs font-semibold text-ink-muted">
            {t.leadFlows.b1AutoIdLabel}
          </span>
        </div>
        <span className="rounded-full bg-surface-subtle px-2.5 py-1 font-mono text-[11px] font-bold text-brand">
          {t.leadFlows.b1AutoIdValue}
        </span>
      </div>

      <div className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <SmoothSelectSheet
          id="f1-branch"
          label={t.leadIntake.branchLabel}
          value={draft.branchId}
          options={branchOptions}
          onChange={(branchId) => onPatch({ branchId })}
          searchable
          searchPlaceholder={t.leadIntake.searchBranchPlaceholder}
          required
        />

        <SmoothSelectSheet
          id="f1-channel"
          label={t.leadIntake.sourcingChannelLabel}
          value={draft.sourcingChannelId as SourcingChannelId}
          options={channelOptions}
          onChange={(sourcingChannelId) => onPatch({ sourcingChannelId, partnerId: "" })}
          searchable
          searchPlaceholder={t.leadIntake.searchChannelPlaceholder}
          required
        />

        {selectedChannel.requiresPartner ? (
          <SmoothSelectSheet
            id="f1-partner"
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

/* ==================== F2: PRODUCT, PURPOSE, AMOUNT & MANUAL LEAD TYPE ==================== */
export function ScreenF2ProductLeadType({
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
        <h1 className="text-lg font-bold text-ink">{t.leadFlows.f2Title}</h1>
        <p className="mt-0.5 text-xs text-ink-muted">
          Tenure maps automatically · select lead readiness manually
        </p>
      </div>

      <LoanProductSelector
        idPrefix="f2"
        draft={draft}
        onPatch={onPatch}
        showTenurePill
      />
    </div>
  );
}

/* ==================== F3: MOBILE, CONSENT (IDENTICAL TO S1) & KYC PATH ==================== */
export function ScreenF3MobileConsentKyc({
  draft,
  leads,
  onPatch,
}: {
  draft: LeadDraftState;
  leads: Lead[];
  onPatch: (patch: Partial<LeadDraftState>) => void;
}) {
  const { t } = useTranslation();
  const [digiSheetOpen, setDigiSheetOpen] = useState(false);
  const [digiSimulateFail, setDigiSimulateFail] = useState(false);

  const phoneValid = PHONE_REGEX.test(draft.phone.trim());
  const consentMode = draft.consentMode ?? "desk_otp";

  // NOTE: Strictly NEVER modifies leadType / nature! Only sets silent kyc_mode = "DIGILOCKER" + single Aadhaar address.
  const startDigiLockerPull = (simulateFailure = false) => {
    setDigiSimulateFail(false);
    setDigiSheetOpen(true);
    onPatch({
      kyc_mode: "DIGILOCKER",
      verificationMode: "digilocker",
      digiLockerStatus: "loading",
    });

    window.setTimeout(() => {
      if (simulateFailure) {
        onPatch({ digiLockerStatus: "failed_cancelled" });
        return;
      }
      const res = kycGateway.pullDigiLockerDocuments(["aadhaar", "pan"], {
        leadId: "F3-PREFILL",
        customerName:
          `${draft.firstName || "Meena"} ${draft.middleName || "Rajesh"} ${draft.lastName || "Sharma"}`.trim(),
        phone: draft.phone,
        address: "House 18, Ward 12, Heera Nagar, Ajmer Road, Jaipur",
        pincode: "302021",
      });
      const panDoc = res.pulledDocs.find((d) => d.docType === "pan");

      onPatch({
        kyc_mode: "DIGILOCKER",
        verificationMode: "digilocker",
        prefillSource: "digilocker",
        digiLockerStatus: "pulled",
        firstName: res.profile.firstName,
        middleName: res.profile.middleName,
        lastName: res.profile.lastName,
        dob: res.profile.dob,
        gender: res.profile.gender,
        digiLockerPhotoUrl: res.profile.photoSvgDataUrl,
        digiLockerAadhaarMasked: maskAadhaarStrict(res.aadhaarMasked),
        digiLockerCkycId: res.ckycId,
        digiLockerPan: panDoc?.docNumberMasked,
        panNumber: panDoc?.docNumberMasked ?? draft.panNumber,
        // Correction: DigiLocker supplies ONE single permanent address (as per Aadhaar)
        permanentAddress: res.profile.permanentAddress,
        permanentPincode: res.profile.permanentPincode,
      });
      setDigiSheetOpen(false);
    }, 600);
  };

  const canPickVerifyPath =
    phoneValid &&
    (consentMode === "remote_link" ||
      (Boolean(draft.dncConsentChecked) &&
        Boolean(draft.b2OtpVerified || draft.dncConsentLog)));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-ink">{t.leadFlows.f3Title}</h1>
        <p className="mt-0.5 text-xs text-ink-muted">
          Verify mobile, capture consent & choose KYC path
        </p>
      </div>

      <MobileConsentSection
        idPrefix="f3"
        draft={draft}
        leads={leads}
        onPatch={onPatch}
        phoneAutoFocus
        preserveVerificationMode
      />

      {/* Verification Path Cards (NEVER alters leadType) */}
      {canPickVerifyPath ? (
        <div className="space-y-2.5">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-muted">
            {t.leadFlows.b2PathLabel}
          </p>

          <OptionCard
            mode="action"
            icon={ShieldCheck}
            title="DigiLocker"
            description={t.leadWizard.digiOptionDesc}
            badge={t.leadFlows.b2DigiBadge}
            badgeTone="success"
            selected={
              draft.kyc_mode === "DIGILOCKER" && draft.digiLockerStatus === "pulled"
            }
            onClick={() => startDigiLockerPull(false)}
          />

          <OptionCard
            mode="radio"
            name="f3VerifyPath"
            value="manual"
            icon={Pencil}
            title={t.leadIntake.modeManualTitle}
            description={t.leadWizard.manualOptionDesc}
            badge={t.leadFlows.b2ManualBadge}
            badgeTone="warning"
            selected={draft.kyc_mode === "MANUAL"}
            onSelect={() =>
              onPatch({
                kyc_mode: "MANUAL",
                verificationMode: "manual",
                prefillSource: "none",
                digiLockerStatus: "idle",
              })
            }
          />
        </div>
      ) : null}

      {/* DigiLocker In-App Fetch Sheet */}
      <BottomSheet
        open={digiSheetOpen}
        onClose={() => setDigiSheetOpen(false)}
        title={t.leadWizard.digiSheetTitle}
        subtitle={`+91 ${draft.phone}`}
      >
        {draft.digiLockerStatus === "loading" ? (
          <div className="space-y-3 py-2" aria-busy="true">
            <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
            <div className="h-20 w-full animate-pulse rounded-2xl bg-slate-200" />
            <div className="h-12 w-full animate-pulse rounded-xl bg-slate-200" />
          </div>
        ) : draft.digiLockerStatus === "failed_cancelled" || digiSimulateFail ? (
          <div className="space-y-3 py-2 text-center">
            <AlertTriangle className="mx-auto h-9 w-9 text-warning" aria-hidden="true" />
            <p className="text-sm font-bold text-ink">
              DigiLocker unavailable or cancelled
            </p>
            <p className="text-xs text-ink-muted">
              You can retry DigiLocker or continue cleanly with manual entry.
            </p>
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => startDigiLockerPull(false)}
                className="min-h-[46px] rounded-xl bg-brand px-3 text-xs font-bold text-white"
              >
                Retry DigiLocker
              </button>
              <button
                type="button"
                onClick={() => {
                  onPatch({
                    kyc_mode: "MANUAL",
                    verificationMode: "manual",
                    prefillSource: "none",
                    digiLockerStatus: "idle",
                  });
                  setDigiSheetOpen(false);
                }}
                className="min-h-[46px] rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-ink"
              >
                {t.leadFlows.b2FallbackManual}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-xs text-ink-muted">
              Verified Aadhaar record loaded. Simulate fallback test if needed:
            </p>
            <button
              type="button"
              onClick={() => startDigiLockerPull(true)}
              className="min-h-[44px] w-full rounded-xl border border-border bg-surface-subtle text-xs font-semibold text-ink-muted"
            >
              {t.leadFlows.b2RetryDigi}
            </button>
          </div>
        )}
      </BottomSheet>
    </div>
  );
}

/* ==================== F4: UNIFIED CUSTOMER DETAILS FORM (SAME LAYOUT BOTH PATHS) ==================== */
export function ScreenF4CustomerDetails({
  draft,
  onPatch,
}: {
  draft: LeadDraftState;
  onPatch: (patch: Partial<LeadDraftState>) => void;
}) {
  const { t } = useTranslation();
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const markTouched = (k: string) =>
    setTouched((prev) => (prev[k] ? prev : { ...prev, [k]: true }));

  const isDigiLocker = draft.kyc_mode === "DIGILOCKER";
  const permPinErr =
    !isDigiLocker && touched.permPin ? validateLeadField("permanentPincode", draft) : undefined;
  const presentAddrErr =
    !draft.presentSameAsPermanent && touched.presentAddr
      ? validateLeadField("presentAddress", draft)
      : undefined;
  const presentPinErr =
    !draft.presentSameAsPermanent && touched.presentPin
      ? validateLeadField("presentPincode", draft)
      : undefined;
  const emailErr = touched.email ? validateLeadField("email", draft) : undefined;
  const effectivePresentPin = draft.presentSameAsPermanent
    ? draft.permanentPincode
    : draft.presentPincode;
  const presentPinMeta = useMemo(
    () => resolvePincodeIntelligence(effectivePresentPin),
    [effectivePresentPin]
  );

  const lockedInputClass =
    "min-h-[46px] w-full cursor-not-allowed rounded-xl border border-border bg-slate-100 px-3 text-base text-ink-muted";
  const editableInputClass =
    "min-h-[46px] w-full rounded-xl border border-border-strong bg-surface px-3 text-base text-ink focus:border-brand";

  const maskedAadhaarDisplay = isDigiLocker
    ? maskAadhaarStrict(draft.digiLockerAadhaarMasked ?? "4821")
    : draft.aadhaarLast4Manual
      ? maskAadhaarStrict(draft.aadhaarLast4Manual)
      : "";

  const handleToggleSameAsPermanent = (checked: boolean) => {
    if (checked) {
      onPatch({
        presentSameAsPermanent: true,
        presentAddress: draft.permanentAddress,
        presentPincode: draft.permanentPincode,
        currentAddress: draft.permanentAddress,
        currentPincode: draft.permanentPincode,
      });
    } else {
      onPatch({
        presentSameAsPermanent: false,
      });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-lg font-bold text-ink">{t.leadFlows.f4Title}</h1>
          <p className="mt-0.5 text-xs text-ink-muted">
            {isDigiLocker ? t.leadFlows.f4LockedDigiHint : t.leadWizard.step4SubManual}
          </p>
        </div>
        <StatusChip
          variant={isDigiLocker ? "success" : "warning"}
          label={
            isDigiLocker
              ? t.leadFlows.f4DigiVerifiedChip
              : t.leadFlows.f4ManualChip
          }
        />
      </div>

      {/* Unified Form Section 1: Identity & Permanent Address (GREY + NON-EDITABLE on DigiLocker) */}
      <div
        className={cn(
          "space-y-3.5 rounded-2xl border p-4 shadow-xs",
          isDigiLocker
            ? "border-border bg-slate-50/75"
            : "border-border bg-surface"
        )}
      >
        {/* Photo Portrait Row + Masked Aadhaar */}
        <div className="flex items-center gap-3.5">
          {isDigiLocker && draft.digiLockerPhotoUrl ? (
            <img
              src={draft.digiLockerPhotoUrl}
              alt="Aadhaar portrait"
              className="h-16 w-16 shrink-0 rounded-xl border border-border bg-slate-100 object-cover grayscale-[15%]"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-border bg-surface-subtle text-ink-muted">
              <UserCheck className="h-6 w-6" aria-hidden="true" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <label
              htmlFor="f4-aadhaar"
              className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-ink"
            >
              <span>Aadhaar (Masked)</span>
              {isDigiLocker ? (
                <Lock className="h-3 w-3 text-ink-muted" aria-hidden="true" />
              ) : null}
            </label>
            {isDigiLocker ? (
              <input
                id="f4-aadhaar"
                type="text"
                readOnly
                disabled
                value={maskedAadhaarDisplay}
                className={cn(lockedInputClass, "font-mono tabular-nums")}
              />
            ) : (
              <input
                id="f4-aadhaar"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={draft.aadhaarLast4Manual ?? ""}
                onChange={(e) =>
                  onPatch({
                    aadhaarLast4Manual: e.target.value.replace(/\D/g, "").slice(0, 4),
                  })
                }
                placeholder="Last 4 digits (optional)"
                className={cn(editableInputClass, "font-mono tabular-nums")}
              />
            )}
          </div>
        </div>

        {/* Name Fields */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="f4-first" className="mb-1 block text-xs font-semibold text-ink">
              {t.leadIntake.firstNameLabel} <span className="text-danger">*</span>
            </label>
            <input
              id="f4-first"
              type="text"
              readOnly={isDigiLocker}
              disabled={isDigiLocker}
              autoComplete="given-name"
              value={draft.firstName}
              onChange={(e) => onPatch({ firstName: e.target.value })}
              placeholder="Meena"
              className={isDigiLocker ? lockedInputClass : editableInputClass}
            />
          </div>
          <div>
            <label htmlFor="f4-last" className="mb-1 block text-xs font-semibold text-ink">
              {t.leadIntake.lastNameLabel} <span className="text-danger">*</span>
            </label>
            <input
              id="f4-last"
              type="text"
              readOnly={isDigiLocker}
              disabled={isDigiLocker}
              autoComplete="family-name"
              value={draft.lastName}
              onChange={(e) => onPatch({ lastName: e.target.value })}
              placeholder="Sharma"
              className={isDigiLocker ? lockedInputClass : editableInputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="f4-mid" className="mb-1 block text-xs font-semibold text-ink-muted">
            {t.leadIntake.middleNameLabel} ({t.common.optional})
          </label>
          <input
            id="f4-mid"
            type="text"
            readOnly={isDigiLocker}
            disabled={isDigiLocker}
            value={draft.middleName}
            onChange={(e) => onPatch({ middleName: e.target.value })}
            className={isDigiLocker ? lockedInputClass : editableInputClass}
          />
        </div>

        {/* DOB + Gender */}
        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label htmlFor="f4-dob" className="mb-1 block text-xs font-semibold text-ink">
              {t.kyc.dob} <span className="text-danger">*</span>
            </label>
            <input
              id="f4-dob"
              type="date"
              readOnly={isDigiLocker}
              disabled={isDigiLocker}
              value={draft.dob ?? ""}
              onChange={(e) => onPatch({ dob: e.target.value })}
              className={cn(
                isDigiLocker ? lockedInputClass : editableInputClass,
                "font-mono text-sm tabular-nums"
              )}
            />
          </div>
          <div>
            <label htmlFor="f4-gender" className="mb-1 block text-xs font-semibold text-ink">
              {t.leadFlows.f4GenderLabel} <span className="text-danger">*</span>
            </label>
            <select
              id="f4-gender"
              disabled={isDigiLocker}
              value={draft.gender ?? ""}
              onChange={(e) =>
                onPatch({
                  gender: (e.target.value || undefined) as LeadDraftState["gender"],
                })
              }
              className={isDigiLocker ? lockedInputClass : editableInputClass}
            >
              <option value="">Select</option>
              <option value="FEMALE">Female</option>
              <option value="MALE">Male</option>
              <option value="OTHER">Other</option>
            </select>
          </div>
        </div>

        {/* Permanent address (as per Aadhaar) */}
        <div className="space-y-2.5 border-t border-border/70 pt-3">
          <div>
            <label htmlFor="f4-perm-addr" className="mb-1 block text-xs font-semibold text-ink">
              {t.leadFlows.f4PermAadhaarLabel} <span className="text-danger">*</span>
            </label>
            <input
              id="f4-perm-addr"
              type="text"
              readOnly={isDigiLocker}
              disabled={isDigiLocker}
              value={draft.permanentAddress}
              onChange={(e) => {
                const permanentAddress = e.target.value;
                onPatch({
                  permanentAddress,
                  ...(draft.presentSameAsPermanent
                    ? { presentAddress: permanentAddress, currentAddress: permanentAddress }
                    : {}),
                });
              }}
              placeholder="House / Ward / Street as on Aadhaar"
              className={isDigiLocker ? lockedInputClass : editableInputClass}
            />
          </div>

          <div>
            <label htmlFor="f4-perm-pin" className="mb-1 block text-xs font-semibold text-ink">
              Permanent {t.addLead.pincode} <span className="text-danger">*</span>
            </label>
            <input
              id="f4-perm-pin"
              type="text"
              inputMode="numeric"
              maxLength={6}
              readOnly={isDigiLocker}
              disabled={isDigiLocker}
              value={draft.permanentPincode}
              onChange={(e) => {
                const permanentPincode = e.target.value.replace(/\D/g, "").slice(0, 6);
                onPatch({
                  permanentPincode,
                  ...(draft.presentSameAsPermanent
                    ? { presentPincode: permanentPincode, currentPincode: permanentPincode }
                    : {}),
                });
              }}
              placeholder="302021"
              onBlur={() => markTouched("permPin")}
              aria-invalid={Boolean(permPinErr)}
              aria-describedby={permPinErr ? "f4-perm-pin-err" : undefined}
              className={cn(
                isDigiLocker ? lockedInputClass : editableInputClass,
                permPinErr && "border-danger",
                "font-mono tabular-nums"
              )}
            />
            {permPinErr ? (
              <p id="f4-perm-pin-err" className="mt-1 text-xs font-medium text-danger">
                {permPinErr}
              </p>
            ) : null}
          </div>
        </div>
      </div>

      {/* Unified Form Section 2: ALWAYS EDITABLE Present Address + Email */}
      <div className="space-y-3.5 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <label className="flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface-subtle/50 px-3">
          <input
            type="checkbox"
            checked={Boolean(draft.presentSameAsPermanent)}
            onChange={(e) => handleToggleSameAsPermanent(e.target.checked)}
            className="h-5 w-5 rounded accent-brand"
          />
          <span className="text-xs font-semibold text-ink">
            {t.leadFlows.f4SameAsPermLabel}
          </span>
        </label>

        <div>
          <label htmlFor="f4-present-addr" className="mb-1 block text-xs font-semibold text-ink">
            {t.leadFlows.f4PresentAddrLabel} <span className="text-danger">*</span>
          </label>
          <input
            id="f4-present-addr"
            type="text"
            readOnly={Boolean(draft.presentSameAsPermanent)}
            disabled={Boolean(draft.presentSameAsPermanent)}
            autoComplete="street-address"
            value={
              draft.presentSameAsPermanent
                ? draft.permanentAddress
                : draft.presentAddress
            }
            onChange={(e) =>
              onPatch({
                presentAddress: e.target.value,
                currentAddress: e.target.value,
              })
            }
            placeholder="Current residence or shop address"
            onBlur={() => markTouched("presentAddr")}
            aria-invalid={Boolean(presentAddrErr)}
            aria-describedby={presentAddrErr ? "f4-present-addr-err" : undefined}
            className={cn(
              draft.presentSameAsPermanent ? lockedInputClass : editableInputClass,
              presentAddrErr && "border-danger"
            )}
          />
          {presentAddrErr ? (
            <p id="f4-present-addr-err" className="mt-1 text-xs font-medium text-danger">
              {presentAddrErr}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="f4-present-pin" className="mb-1 block text-xs font-semibold text-ink">
            Present {t.addLead.pincode} <span className="text-danger">*</span>
          </label>
          <input
            id="f4-present-pin"
            type="text"
            inputMode="numeric"
            maxLength={6}
            readOnly={Boolean(draft.presentSameAsPermanent)}
            disabled={Boolean(draft.presentSameAsPermanent)}
            autoComplete="postal-code"
            value={
              draft.presentSameAsPermanent
                ? draft.permanentPincode
                : draft.presentPincode
            }
            onChange={(e) => {
              const pin = e.target.value.replace(/\D/g, "").slice(0, 6);
              onPatch({ presentPincode: pin, currentPincode: pin });
            }}
            placeholder="302019"
            onBlur={() => markTouched("presentPin")}
            aria-invalid={Boolean(presentPinErr)}
            aria-describedby={presentPinErr ? "f4-present-pin-err" : undefined}
            className={cn(
              draft.presentSameAsPermanent ? lockedInputClass : editableInputClass,
              presentPinErr && "border-danger",
              "font-mono tabular-nums"
            )}
          />
          {presentPinErr ? (
            <p id="f4-present-pin-err" className="mt-1 text-xs font-medium text-danger">
              {presentPinErr}
            </p>
          ) : presentPinMeta ? (
            <p className="mt-1 text-[11px] font-semibold text-success">
              {presentPinMeta.city}, {presentPinMeta.state} · {presentPinMeta.zone}
            </p>
          ) : null}
        </div>

        <div className="border-t border-border/70 pt-3">
          <label
            htmlFor="f4-email"
            className="mb-1 flex items-center justify-between gap-2 text-xs font-semibold text-ink"
          >
            <span className="inline-flex items-center gap-1.5">
              <Mail className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              <span>{t.leadIntake.emailLabel}</span>
            </span>
            <span className="text-[10px] font-medium text-brand">
              {t.leadFlows.f4EmailRecTag}
            </span>
          </label>
          <input
            id="f4-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            value={draft.email}
            onChange={(e) => onPatch({ email: e.target.value })}
            placeholder="customer@example.com"
            onBlur={() => markTouched("email")}
            aria-invalid={Boolean(emailErr)}
            aria-describedby={emailErr ? "f4-email-err" : undefined}
            className={cn(editableInputClass, emailErr && "border-danger")}
          />
          {emailErr ? (
            <p id="f4-email-err" className="mt-1 text-xs font-medium text-danger">
              {emailErr}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ==================== F5: CUSTOMER LIVENESS SELFIE CAPTURE ==================== */
export function ScreenF5LiveCapture({
  draft,
  onPatch,
}: {
  draft: LeadDraftState;
  onPatch: (patch: Partial<LeadDraftState>) => void;
}) {
  const { t } = useTranslation();

  const branch = useMemo(
    () => MGHF_BRANCHES.find((b) => b.id === draft.branchId) ?? MGHF_BRANCHES[0],
    [draft.branchId]
  );

  const applicantName =
    [draft.firstName, draft.lastName].filter(Boolean).join(" ").trim() ||
    draft.customerNameSingle?.trim() ||
    "Customer";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-ink">{t.leadFlows.f5Title}</h1>
        <p className="mt-0.5 text-xs text-ink-muted">{t.leadFlows.f5Subtitle}</p>
      </div>

      <LiveCameraCaptureCard
        slot="customer_selfie"
        title={t.leadFlows.f5SelfieTitle}
        description={t.leadFlows.f5SelfieDesc}
        cameraFacing="user"
        applicantName={applicantName}
        branchGeo={{ lat: Number(branch.lat), lng: Number(branch.lng) }}
        value={draft.liveCaptures?.selfie}
        onAccept={(photo) =>
          onPatch({
            liveCaptures: {
              ...draft.liveCaptures,
              selfie: photo,
            },
          })
        }
      />
    </div>
  );
}

/* ==================== F6: OWNERSHIP (SELF DEFAULT OR HAND OFF) ==================== */
export function ScreenF6Ownership({
  draft,
  currentOfficer,
  onPatch,
}: {
  draft: LeadDraftState;
  currentOfficer: BranchOfficer;
  onPatch: (patch: Partial<LeadDraftState>) => void;
}) {
  const { t } = useTranslation();
  const others = BRANCH_OFFICERS.filter((o) => o.id !== currentOfficer.id);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-bold text-ink">{t.leadFlows.f6Title}</h1>
        <p className="mt-0.5 text-xs text-ink-muted">
          Pre-selected to you — tap hand off only if reassigning
        </p>
      </div>

      <div className="rounded-2xl border border-brand/35 bg-brand-tint/35 p-4 shadow-xs">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand text-white">
            <UserCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-ink">
              {t.leadFlows.b5MyselfCard} ({currentOfficer.name} · {currentOfficer.id})
            </p>
            <p className="text-xs text-ink-muted">{currentOfficer.beat}</p>
          </div>
        </div>
      </div>

      <label className="flex min-h-[48px] cursor-pointer items-center justify-between gap-2 rounded-2xl border border-border bg-surface px-4 shadow-xs">
        <span className="text-xs font-bold text-ink">{t.leadFlows.b5HandOffToggle}</span>
        <input
          type="checkbox"
          checked={Boolean(draft.handOffEnabled)}
          onChange={(e) =>
            onPatch({
              handOffEnabled: e.target.checked,
              assignedOfficerId: e.target.checked ? others[0]?.id : currentOfficer.id,
            })
          }
          className="h-5 w-5 rounded accent-brand"
        />
      </label>

      {draft.handOffEnabled ? (
        <div className="space-y-2.5">
          {others.map((off) => (
            <OptionCard
              key={off.id}
              mode="radio"
              name="f6HandOff"
              value={off.id}
              icon={Users}
              title={off.name}
              description={`${off.roleTitle} · ${off.beat}`}
              metaRight={`${off.activeCount} active`}
              selected={draft.assignedOfficerId === off.id}
              onSelect={() => onPatch({ assignedOfficerId: off.id })}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
