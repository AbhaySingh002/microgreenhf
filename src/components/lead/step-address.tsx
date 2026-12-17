"use client"

import { Lock } from "lucide-react"
import { motion } from "motion/react"
import { CheckField } from "@/components/lead/check-field"
import { PincodeResult } from "@/components/lead/pincode-result"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { lookupPincode } from "@/lib/lead-validation"
import { CARD_REVEAL_PROPS } from "@/lib/motion"
import type { LeadState, LeadValidationErrors } from "@/lib/lead-types"

interface StepAddressProps {
  state: LeadState
  errors: LeadValidationErrors
  showErrors: boolean
  onPatch: (patch: Partial<LeadState>) => void
}

export function StepAddress({
  state,
  errors,
  showErrors,
  onPatch,
}: StepAddressProps) {
  const permLocked =
    state.kycPath === "digilocker" && state.kycStatus === "verified"

  const showPermPinErr = showErrors && Boolean(errors.permPincode)
  const showPermLine1Err = showErrors && Boolean(errors.permLine1)
  const showPresPinErr = showErrors && Boolean(errors.presPincode)
  const showPresLine1Err = showErrors && Boolean(errors.presLine1)

  const handlePermanentPincode = (raw: string) => {
    const clean = raw.replace(/\D/g, "").slice(0, 6)
    const match = clean.length === 6 ? lookupPincode(clean) : null
    onPatch({
      permanentAddress: {
        ...state.permanentAddress,
        pincode: clean,
        city: match?.city ?? "",
        district: match?.district ?? "",
        state: match?.state ?? "",
      },
    })
  }

  const handlePresentPincode = (raw: string) => {
    const clean = raw.replace(/\D/g, "").slice(0, 6)
    const match = clean.length === 6 ? lookupPincode(clean) : null
    onPatch({
      presentAddressDeclared: false,
      presentAddress: {
        ...state.presentAddress,
        pincode: clean,
        city: match?.city ?? "",
        district: match?.district ?? "",
        state: match?.state ?? "",
      },
    })
  }

  const handleSameToggle = (vals: string[]) => {
    const picked = vals[0]
    if (!picked) return
    const same = picked === "yes"
    onPatch({
      presentSameAsPermanent: same,
      presentAddress: same
        ? { ...state.permanentAddress }
        : state.presentAddress,
    })
  }

  return (
    <FieldSet>
      <FieldLegend className="sr-only">
        Address
      </FieldLegend>

      <FieldGroup>
        {/* Permanent Address (Aadhaar-populated) */}
        <Card className="gap-3.5 p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[16px] font-semibold text-foreground">
              Permanent address
            </h2>
            {permLocked && (
              <Badge variant="verified" className="gap-1">
                <Lock size={12} strokeWidth={2.2} aria-hidden="true" />
                <span>Verified</span>
              </Badge>
            )}
          </div>

          {permLocked ? (
            <p className="text-[14px] text-foreground">
              {[
                state.permanentAddress.line1,
                state.permanentAddress.line2,
                state.permanentAddress.city,
                `${state.permanentAddress.state} ${state.permanentAddress.pincode}`,
              ]
                .filter(Boolean)
                .join(", ")}
            </p>
          ) : (
            <>
          <Field>
            <FieldLabel htmlFor="perm-pincode">
              Pincode
            </FieldLabel>
            <Input
              id="perm-pincode"
              name="permanentPincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={state.permanentAddress.pincode}
              onChange={(e) => handlePermanentPincode(e.target.value)}
              aria-required
              aria-invalid={showPermPinErr || undefined}
              aria-describedby={showPermPinErr ? "perm-pincode-error" : undefined}
            />
            <PincodeResult address={state.permanentAddress} />
            {showPermPinErr && <FieldError id="perm-pincode-error">{errors.permPincode}</FieldError>}
          </Field>

          <Field>
            <FieldLabel htmlFor="perm-line1">
              Address line 1
            </FieldLabel>
            <Input
              id="perm-line1"
              name="permanentLine1"
              value={state.permanentAddress.line1}
              onChange={(e) =>
                onPatch({
                  permanentAddress: {
                    ...state.permanentAddress,
                    line1: e.target.value,
                  },
                })
              }
              aria-required
              aria-invalid={showPermLine1Err || undefined}
              aria-describedby={showPermLine1Err ? "perm-line1-error" : undefined}
            />
            {showPermLine1Err && <FieldError id="perm-line1-error">{errors.permLine1}</FieldError>}
          </Field>

          <Field>
            <FieldLabel htmlFor="perm-line2">
              Address line 2{" "}
              <span className="font-normal text-muted-foreground">
                (optional)
              </span>
            </FieldLabel>
            <Input
              id="perm-line2"
              name="permanentLine2"
              value={state.permanentAddress.line2}
              onChange={(e) =>
                onPatch({
                  permanentAddress: {
                    ...state.permanentAddress,
                    line2: e.target.value,
                  },
                })
              }
            />
          </Field>
            </>
          )}
        </Card>

        {/* Same-as-Permanent Toggle Card */}
        <Card className="gap-3 p-4">
          <Field>
            <FieldLabel>
              Does the customer live here?
            </FieldLabel>
            <ToggleGroup
              variant="segment"
              value={[state.presentSameAsPermanent ? "yes" : "no"]}
              onValueChange={handleSameToggle}
              aria-label="Does the customer live here?"
            >
              <ToggleGroupItem value="yes" className="min-h-[42px] flex-1">
                Yes
              </ToggleGroupItem>
              <ToggleGroupItem value="no" className="min-h-[42px] flex-1">
                No
              </ToggleGroupItem>
            </ToggleGroup>
          </Field>
        </Card>

        {/* Conditional Present Address */}
        {!state.presentSameAsPermanent && (
          <motion.div {...CARD_REVEAL_PROPS}>
            <Card className="gap-3.5 p-4">
              <h2 className="text-[16px] font-semibold text-foreground">
                Present address
              </h2>

              <Field>
                <FieldLabel htmlFor="pres-pincode">
                  Pincode
                </FieldLabel>
                <Input
                  id="pres-pincode"
                  name="presentPincode"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  autoComplete="postal-code"
                  placeholder="e.g. 304021"
                  value={state.presentAddress.pincode}
                  onChange={(e) => handlePresentPincode(e.target.value)}
                  aria-required
                  aria-invalid={showPresPinErr || undefined}
              aria-describedby={showPresPinErr ? "pres-pincode-error" : undefined}
                />
                <PincodeResult address={state.presentAddress} />
                {showPresPinErr && (
                  <FieldError id="pres-pincode-error">{errors.presPincode}</FieldError>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="pres-line1">
                  Address line 1
                </FieldLabel>
                <Input
                  id="pres-line1"
                  name="presentLine1"
                  autoComplete="address-line1"
                  placeholder="House no., street"
                  value={state.presentAddress.line1}
                  onChange={(e) =>
                    onPatch({
                      presentAddressDeclared: false,
                      presentAddress: {
                        ...state.presentAddress,
                        line1: e.target.value,
                      },
                    })
                  }
                  aria-required
                  aria-invalid={showPresLine1Err || undefined}
              aria-describedby={showPresLine1Err ? "pres-line1-error" : undefined}
                />
                {showPresLine1Err && (
                  <FieldError id="pres-line1-error">{errors.presLine1}</FieldError>
                )}
              </Field>

              <Field>
                <FieldLabel htmlFor="pres-line2">
                  Address line 2{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </FieldLabel>
                <Input
                  id="pres-line2"
                  name="presentLine2"
                  autoComplete="address-line2"
                  placeholder="Landmark"
                  value={state.presentAddress.line2}
                  onChange={(e) =>
                    onPatch({
                      presentAddressDeclared: false,
                      presentAddress: {
                        ...state.presentAddress,
                        line2: e.target.value,
                      },
                    })
                  }
                />
              </Field>

              <CheckField
                id="pres-declared"
                checked={state.presentAddressDeclared}
                error={showErrors ? errors.presDeclared : undefined}
                onChange={(presentAddressDeclared) =>
                  onPatch({ presentAddressDeclared })
                }
              >
                The customer confirms they live at this address now.
              </CheckField>
            </Card>
          </motion.div>
        )}
      </FieldGroup>
    </FieldSet>
  )
}
