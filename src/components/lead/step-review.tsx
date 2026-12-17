"use client"

import * as React from "react"
import { CheckField } from "@/components/lead/check-field"
import { SummaryRows } from "@/components/lead/summary-rows"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  calculateDistanceFromBranchKm,
  formatCustomerFullName,
  formatDateDisplay,
  formatInr,
  formatPhoneDisplay,
  getEffectivePresentAddress,
} from "@/lib/lead-validation"
import { CONSENT_LABELS } from "@/lib/consent"
import type {
  AddressBlock,
  ConsentPurpose,
  LeadState,
  LeadValidationErrors,
  StepId,
} from "@/lib/lead-types"

interface StepReviewProps {
  state: LeadState
  errors: LeadValidationErrors
  showErrors: boolean
  onPatch: (patch: Partial<LeadState>) => void
  onJumpToStep: (stepId: StepId) => void
}

function formatAddressLines(addr: AddressBlock): string {
  const street = [addr.line1, addr.line2].filter(Boolean).join(", ")
  const area = [...new Set([addr.city, addr.district, addr.state])]
  return (
    [street, ...area, addr.pincode].filter(Boolean).join(", ") || "Not set"
  )
}

function ReviewSection({
  title,
  badge,
  onEdit,
  children,
}: {
  title: string
  badge?: React.ReactNode
  onEdit: () => void
  children: React.ReactNode
}) {
  return (
    <Card className="gap-1 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[16px] font-semibold text-foreground">{title}</h2>
          {badge}
        </div>
        <Button
          type="button"
          variant="ghost"
          size="pill"
          aria-label={`Edit ${title.toLowerCase()}`}
          className="-me-2"
          onClick={onEdit}
        >
          Edit
        </Button>
      </div>
      {children}
    </Card>
  )
}

export function StepReview({
  state,
  errors,
  showErrors,
  onPatch,
  onJumpToStep,
}: StepReviewProps) {
  const consentGiven = (Object.keys(CONSENT_LABELS) as ConsentPurpose[])
    .filter((purpose) => state.consents[purpose])
    .map((purpose) => CONSENT_LABELS[purpose])
    .join(", ")
  const fullName =
    formatCustomerFullName(
      state.firstName,
      state.middleName,
      state.lastName
    ) || "Not entered"
  const effectivePresent = getEffectivePresentAddress(state)
  const distanceKm =
    state.distanceKm ?? calculateDistanceFromBranchKm(state)

  return (
    <div className="flex flex-col gap-3">
      <ReviewSection
        title="Loan"
        onEdit={() => onJumpToStep("loan")}
      >
        <SummaryRows
          items={[
            { label: "Product", value: state.loanProduct || "—" },
            { label: "Category", value: state.loanCategory || "—" },
            { label: "Purpose", value: state.loanPurpose || "—" },
            {
              label: "Amount",
              value: formatInr(state.amount),
            },
            ...(state.customerType === "Non-Individual"
              ? [{ label: "Firm", value: state.entityName || "—" }]
              : []),
          ]}
        />
      </ReviewSection>

      <ReviewSection
        title="Identity"
        badge={
          state.kycPath === "digilocker" ? (
            <Badge variant="verified" className="px-2.5 py-1 text-[12px]">
              DigiLocker
            </Badge>
          ) : (
            <Badge variant="info" className="px-2.5 py-1 text-[12px]">
              Scanned
            </Badge>
          )
        }
        onEdit={() => onJumpToStep("kyc")}
      >
        <SummaryRows
          items={[
            {
              label:
                state.customerType === "Non-Individual"
                  ? "Signatory"
                  : "Name",
              value: fullName,
            },
            {
              label: "Date of birth",
              value: formatDateDisplay(state.dob) || "—",
            },
            { label: "Gender", value: state.gender || "—" },
            {
              label: "PAN",
              value: state.noPan ? "Form 97 signed" : state.panNumber || "—",
            },
            {
              label: state.idType,
              value:
                (state.idType === "Aadhaar"
                  ? state.maskedAadhaar
                  : state.idNumber) || "—",
            },
          ]}
        />
      </ReviewSection>

      <ReviewSection
        title="Address"
        onEdit={() => onJumpToStep("address")}
      >
        <SummaryRows
          items={[
            {
              label: "Permanent",
              value: formatAddressLines(state.permanentAddress),
            },
            {
              label: "Present",
              value: state.presentSameAsPermanent
                ? "Same as permanent"
                : formatAddressLines(effectivePresent),
            },
          ]}
        />
      </ReviewSection>

      <ReviewSection
        title="Mobile and consent"
        onEdit={() => onJumpToStep("phone")}
      >
        <SummaryRows
          items={[
            {
              label: "Verified number",
              value: formatPhoneDisplay(state.phone),
            },
            { label: "Agreed to", value: consentGiven },
            ...(state.dedupeMatch
              ? [
                  {
                    label: "Existing lead",
                    value: state.dedupeMatch.leadId,
                  },
                ]
              : []),
          ]}
        />
      </ReviewSection>

      <ReviewSection
        title="Photo"
        onEdit={() => onJumpToStep("photo")}
      >
        <div className="flex items-center gap-3 pt-1">
          {state.photoDataUrl && (
            <img
              src={state.photoDataUrl}
              alt={`Photo of ${fullName}`}
              className="size-14 shrink-0 rounded-sm object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
            />
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p className="text-[14px] font-semibold text-foreground">
              Taken live with location
            </p>
            <p className="text-[13px] text-muted-foreground tabular-nums">
              {state.photoCapturedAt}
            </p>
          </div>
        </div>
      </ReviewSection>

      <ReviewSection
        title="Priority and source"
        onEdit={() => onJumpToStep("crm")}
      >
        <SummaryRows
          items={[
            { label: "Priority", value: state.leadType || "—" },
            {
              label: "Follow-up",
              value: formatDateDisplay(state.followUpDate) || "Not set",
            },
            {
              label: "Branch",
              value: state.branchName,
            },
            ...(distanceKm !== null
              ? [
                  {
                    label: "Distance",
                    value: `${distanceKm.toFixed(2)} km`,
                  },
                ]
              : []),
            { label: "Source", value: state.sourceOfLead || "—" },
            ...(state.partnerName
              ? [{ label: "Partner", value: state.partnerName }]
              : []),
          ]}
        />
      </ReviewSection>

      <Card className="p-4">
        <CheckField
          id="details-confirmed"
          checked={state.detailsConfirmed}
          error={showErrors ? errors.detailsConfirmed : undefined}
          onChange={(detailsConfirmed) => onPatch({ detailsConfirmed })}
        >
          The customer has checked these details and says they are correct.
        </CheckField>
      </Card>
    </div>
  )
}
