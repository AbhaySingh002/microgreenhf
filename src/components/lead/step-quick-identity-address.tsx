"use client"

import { PincodeResult } from "@/components/lead/pincode-result"
import { Card } from "@/components/ui/card"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { getLocalDateIso } from "@/lib/lead-config"
import { evaluateAgePolicy, lookupPincode } from "@/lib/lead-validation"
import type { LeadState, LeadValidationErrors } from "@/lib/lead-types"

interface StepQuickIdentityAddressProps {
  state: LeadState
  errors: LeadValidationErrors
  showErrors: boolean
  onPatch: (patch: Partial<LeadState>) => void
}

export function StepQuickIdentityAddress({
  state,
  errors,
  showErrors,
  onPatch,
}: StepQuickIdentityAddressProps) {
  const isEntity = state.customerType === "Non-Individual"
  const ageEval = evaluateAgePolicy(state.dob)
  const todayIso = getLocalDateIso(0)

  const showFirstErr = showErrors && Boolean(errors.firstName)
  const showLastErr = showErrors && Boolean(errors.lastName)
  const showDobErr = showErrors && Boolean(errors.dob)
  const showPinErr = showErrors && Boolean(errors.presPincode)
  const showLine1Err = showErrors && Boolean(errors.presLine1)

  const handlePincodeChange = (raw: string) => {
    const clean = raw.replace(/\D/g, "").slice(0, 6)
    const match = clean.length === 6 ? lookupPincode(clean) : null
    onPatch({
      presentAddress: {
        ...state.presentAddress,
        pincode: clean,
        city: match?.city ?? "",
        district: match?.district ?? "",
        state: match?.state ?? "",
      },
    })
  }

  return (
    <FieldSet>
      <FieldLegend className="sr-only">
        Customer details
      </FieldLegend>
      <FieldGroup>
        {/* Block 2 — Quick Identity */}
        <Card className="gap-3.5 p-4">
          <h2 className="text-[16px] font-semibold text-foreground">
            {isEntity ? "Authorised signatory" : "Name and birth date"}
          </h2>

          <Field>
            <FieldLabel htmlFor="quick-first-name">
              First name
            </FieldLabel>
            <Input
              id="quick-first-name"
              name="firstName"
              type="text"
              autoComplete="given-name"
              placeholder="e.g. Ramesh"
              value={state.firstName}
              onChange={(e) => onPatch({ firstName: e.target.value })}
              aria-required
              aria-invalid={showFirstErr || undefined}
              aria-describedby={showFirstErr ? "quick-first-error" : undefined}
            />
            {showFirstErr && (
              <FieldError id="quick-first-error">{errors.firstName}</FieldError>
            )}
          </Field>

          <Field>
            <FieldLabel htmlFor="quick-middle-name">
              Middle name{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </FieldLabel>
            <Input
              id="quick-middle-name"
              name="middleName"
              type="text"
              autoComplete="additional-name"
              placeholder="e.g. Kumar"
              value={state.middleName}
              onChange={(e) => onPatch({ middleName: e.target.value })}
            />
          </Field>

          <Field>
            <FieldLabel htmlFor="quick-last-name">
              Last name
            </FieldLabel>
            <Input
              id="quick-last-name"
              name="lastName"
              type="text"
              autoComplete="family-name"
              placeholder="e.g. Sharma"
              value={state.lastName}
              onChange={(e) => onPatch({ lastName: e.target.value })}
              aria-required
              aria-invalid={showLastErr || undefined}
              aria-describedby={showLastErr ? "quick-last-error" : undefined}
            />
            {showLastErr && (
              <FieldError id="quick-last-error">{errors.lastName}</FieldError>
            )}
          </Field>

          <Field>
            <FieldLabel htmlFor="quick-dob">
              Date of birth
            </FieldLabel>
            <Input
              id="quick-dob"
              name="dob"
              type="date"
              autoComplete="bday"
              max={todayIso}
              min="1930-01-01"
              value={state.dob}
              onChange={(e) => onPatch({ dob: e.target.value })}
              aria-required
              aria-invalid={showDobErr || undefined}
              aria-describedby="quick-dob-status quick-dob-error"
            />
            <div
              id="quick-dob-status"
              role="status"
              aria-live="polite"
              className="empty:-mt-1.5"
            >
              {ageEval.status === "eligible" && (
                <FieldDescription>{ageEval.message}</FieldDescription>
              )}
              {ageEval.status === "outside_policy" && (
                <p className="text-[13px] font-medium text-[var(--c-warn-fg)]">
                  {ageEval.message}
                </p>
              )}
            </div>
            {showDobErr && (
              <FieldError id="quick-dob-error">{errors.dob}</FieldError>
            )}
          </Field>
        </Card>

        {/* Block 3 — Quick Present Address Only */}
        <Card className="gap-3.5 p-4">
          <h2 className="text-[16px] font-semibold text-foreground">
            Present address
          </h2>

          <Field>
            <FieldLabel htmlFor="quick-pincode">
              Pincode
            </FieldLabel>
            <Input
              id="quick-pincode"
              name="presentPincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              autoComplete="postal-code"
              placeholder="e.g. 304021"
              value={state.presentAddress.pincode}
              onChange={(e) => handlePincodeChange(e.target.value)}
              aria-required
              aria-invalid={showPinErr || undefined}
              aria-describedby="quick-pincode-lookup quick-pincode-error"
            />

            <div
              id="quick-pincode-lookup"
              role="status"
              aria-live="polite"
              className="empty:-mt-1.5"
            >
              <PincodeResult address={state.presentAddress} />
            </div>

            {showPinErr && (
              <FieldError id="quick-pincode-error">
                {errors.presPincode}
              </FieldError>
            )}
          </Field>

          <Field>
            <FieldLabel htmlFor="quick-line1">
              Address line 1
            </FieldLabel>
            <Input
              id="quick-line1"
              name="presentLine1"
              type="text"
              autoComplete="address-line1"
              placeholder="House no., street"
              value={state.presentAddress.line1}
              onChange={(e) =>
                onPatch({
                  presentAddress: {
                    ...state.presentAddress,
                    line1: e.target.value,
                  },
                })
              }
              aria-required
              aria-invalid={showLine1Err || undefined}
              aria-describedby={showLine1Err ? "quick-line1-error" : undefined}
            />
            {showLine1Err && (
              <FieldError id="quick-line1-error">{errors.presLine1}</FieldError>
            )}
          </Field>

          <Field>
            <FieldLabel htmlFor="quick-line2">
              Address line 2{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </FieldLabel>
            <Input
              id="quick-line2"
              name="presentLine2"
              type="text"
              autoComplete="address-line2"
              placeholder="Landmark"
              value={state.presentAddress.line2}
              onChange={(e) =>
                onPatch({
                  presentAddress: {
                    ...state.presentAddress,
                    line2: e.target.value,
                  },
                })
              }
            />
          </Field>
        </Card>
      </FieldGroup>
    </FieldSet>
  )
}
