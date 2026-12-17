"use client"

import * as React from "react"
import {
  CheckCircle2,
  FileScan,
  Lock,
  ShieldCheck,
} from "lucide-react"
import { motion } from "motion/react"
import { CheckField, ConsentCheck } from "@/components/lead/check-field"
import { PickerField } from "@/components/lead/picker-sheet"
import { SummaryRows } from "@/components/lead/summary-rows"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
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
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  DIGILOCKER_SAMPLE,
  GENDERS,
  ID_TYPES,
  getLocalDateIso,
  OCR_SAMPLE,
} from "@/lib/lead-config"
import {
  evaluateAgePolicy,
  formatCustomerFullName,
  formatDateDisplay,
  maskAadhaarNumber,
} from "@/lib/lead-validation"
import { CARD_REVEAL_PROPS } from "@/lib/motion"
import type { KycPath, LeadState, LeadValidationErrors } from "@/lib/lead-types"

interface StepKycProps {
  state: LeadState
  errors: LeadValidationErrors
  showErrors: boolean
  onPatch: (patch: Partial<LeadState>) => void
}

export function StepKyc({
  state,
  errors,
  showErrors,
  onPatch,
}: StepKycProps) {
  const [consentOpen, setConsentOpen] = React.useState(false)
  const [scanningDoc, setScanningDoc] = React.useState<
    "aadhaar" | "pan" | null
  >(null)

  const todayIso = getLocalDateIso(0)
  const ageEval = evaluateAgePolicy(state.dob)

  const showPathErr = showErrors && Boolean(errors.kycPath)
  const showStatusErr = showErrors && Boolean(errors.kycStatus)
  const showOcrDocsErr = showErrors && Boolean(errors.ocrDocuments)
  const showFirstErr = showErrors && Boolean(errors.firstName)
  const showLastErr = showErrors && Boolean(errors.lastName)
  const showDobErr = showErrors && Boolean(errors.dob)
  const showPanErr = showErrors && Boolean(errors.panNumber)

  const handleSelectPath = (vals: string[]) => {
    const next = vals[0] as KycPath | undefined
    if (!next || next === state.kycPath) return

    if (next === "digilocker") {
      onPatch({
        kycPath: "digilocker",
        kycStatus: "idle",
      })
    } else {
      onPatch({
        kycPath: "ocr",
        kycStatus:
          state.ocrAadhaarUploaded && state.ocrPanUploaded ? "verified" : "idle",
      })
    }
  }

  const handleApproveDigiLocker = () => {
    onPatch({ kycPath: "digilocker", kycStatus: "fetching" })
    window.setTimeout(() => {
      onPatch({
        kycPath: "digilocker",
        kycStatus: "verified",
        firstName: DIGILOCKER_SAMPLE.firstName,
        middleName: DIGILOCKER_SAMPLE.middleName,
        lastName: DIGILOCKER_SAMPLE.lastName,
        gender: DIGILOCKER_SAMPLE.gender,
        idType: "Aadhaar",
        noPan: false,
        dob: DIGILOCKER_SAMPLE.dob,
        panNumber: DIGILOCKER_SAMPLE.panNumber,
        maskedAadhaar: DIGILOCKER_SAMPLE.maskedAadhaar,
        kycPhotoUrl: DIGILOCKER_SAMPLE.kycPhotoUrl,
        permanentAddress: { ...DIGILOCKER_SAMPLE.permanentAddress },
      })
      setConsentOpen(false)
    }, 550)
  }

  const handleScanDoc = (docType: "aadhaar" | "pan") => {
    setScanningDoc(docType)
    window.setTimeout(() => {
      const nextAadhaar = docType === "aadhaar" ? true : state.ocrAadhaarUploaded
      const nextPan = docType === "pan" ? true : state.ocrPanUploaded
      const bothReady = nextAadhaar && (nextPan || state.noPan)

      const patch: Partial<LeadState> = {
        kycPath: "ocr",
        ocrAadhaarUploaded: nextAadhaar,
        ocrPanUploaded: nextPan,
        kycStatus: bothReady ? "verified" : "idle",
      }

      if (docType === "aadhaar") {
        if (usesAadhaar) {
          patch.ocrAadhaarPreviewUrl = OCR_SAMPLE.ocrAadhaarPreviewUrl
          patch.maskedAadhaar = maskAadhaarNumber("910088127392")
        }
        patch.gender = state.gender || OCR_SAMPLE.gender
        patch.kycPhotoUrl = OCR_SAMPLE.kycPhotoUrl
        patch.firstName = state.firstName || OCR_SAMPLE.firstName
        patch.middleName = state.middleName || OCR_SAMPLE.middleName
        patch.lastName = state.lastName || OCR_SAMPLE.lastName
        patch.dob = state.dob || OCR_SAMPLE.dob
        patch.permanentAddress =
          state.permanentAddress.line1 || state.permanentAddress.pincode
            ? state.permanentAddress
            : { ...OCR_SAMPLE.permanentAddress }
      }

      if (docType === "pan") {
        patch.ocrPanPreviewUrl = OCR_SAMPLE.ocrPanPreviewUrl
        patch.panNumber = state.panNumber || OCR_SAMPLE.panNumber
        patch.firstName = state.firstName || OCR_SAMPLE.firstName
        patch.middleName = state.middleName || OCR_SAMPLE.middleName
        patch.lastName = state.lastName || OCR_SAMPLE.lastName
        patch.dob = state.dob || OCR_SAMPLE.dob
      }

      onPatch(patch)
      setScanningDoc(null)
    }, 400)
  }

  const handleConsentPatch = (patch: Partial<LeadState>) =>
    // Withdrawing consent also drops what was fetched under it
    onPatch(
      patch.consents?.kyc
        ? patch
        : { ...patch, kycPath: "none", kycStatus: "idle" }
    )

  const handleIdTypeChange = (idType: string) => {
    if (idType === state.idType) return
    onPatch({
      idType,
      idNumber: "",
      maskedAadhaar: "",
      ocrAadhaarUploaded: false,
      ocrAadhaarPreviewUrl: "",
      kycStatus: "idle",
    })
  }

  const usesAadhaar = state.idType === "Aadhaar"

  const isDigiLocked =
    state.kycPath === "digilocker" && state.kycStatus === "verified"
  const isOcrExtracted =
    state.kycPath === "ocr" &&
    (state.ocrAadhaarUploaded || state.ocrPanUploaded)

  return (
    <FieldSet>
      <FieldLegend className="sr-only">
        Identity verification
      </FieldLegend>

      {state.upgradedFromLeadId && (
        <p className="text-[13px] text-muted-foreground">
          We filled in the loan and address from the quick lead.
        </p>
      )}

      <FieldGroup>
        <Card className="p-4">
          <ConsentCheck
            state={state}
            purpose="kyc"
            error={showErrors ? errors.consentKyc : undefined}
            onPatch={handleConsentPatch}
          />
        </Card>

        {/* Two-Path KYC Selector */}
        {state.consents.kyc && (
        <Field>
          <ToggleGroup
            variant="segment"
            value={state.kycPath === "none" ? [] : [state.kycPath]}
            onValueChange={handleSelectPath}
            aria-label="KYC method"
          >
            <ToggleGroupItem
              value="digilocker"
              data-step-error-focus={showPathErr ? "true" : undefined}
              aria-describedby={showPathErr ? "kyc-path-error" : undefined}
              className="min-h-[44px] flex-1">
              <ShieldCheck size={16} strokeWidth={2} aria-hidden="true" />
              <span>DigiLocker</span>
            </ToggleGroupItem>
            <ToggleGroupItem value="ocr" className="min-h-[44px] flex-1">
              <FileScan size={16} strokeWidth={2} aria-hidden="true" />
              <span>Scan ID</span>
            </ToggleGroupItem>
          </ToggleGroup>
          {showPathErr && (
            <FieldError id="kyc-path-error">
              {errors.kycPath}
            </FieldError>
          )}
        </Field>
        )}

        {/* PATH A — DigiLocker */}
        {state.kycPath === "digilocker" && !isDigiLocked && (
          <motion.div {...CARD_REVEAL_PROPS} className="flex flex-col gap-2">
            <Button
              type="button"
              variant="secondary"
              data-step-error-focus={showStatusErr ? "true" : undefined}
              onClick={() => setConsentOpen(true)}
            >
              <span>Fetch from DigiLocker</span>
            </Button>
            {showStatusErr && <FieldError>{errors.kycStatus}</FieldError>}
          </motion.div>
        )}

        {isDigiLocked && (
          <motion.div {...CARD_REVEAL_PROPS}>
            <Card className="gap-2 p-4">
              <div className="flex items-center gap-3">
                {state.kycPhotoUrl && (
                  <img
                    src={state.kycPhotoUrl}
                    alt=""
                    className="size-12 shrink-0 rounded-sm object-cover outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                  />
                )}
                <p className="min-w-0 flex-1 text-[16px] font-semibold text-foreground">
                  {formatCustomerFullName(
                    state.firstName,
                    state.middleName,
                    state.lastName
                  )}
                </p>
                <Badge variant="verified" className="gap-1">
                  <Lock size={12} strokeWidth={2.2} aria-hidden="true" />
                  <span>Verified</span>
                </Badge>
              </div>
              <SummaryRows
                items={[
                  { label: "Date of birth", value: formatDateDisplay(state.dob) },
                  { label: "Gender", value: state.gender },
                  { label: "PAN", value: state.panNumber },
                  { label: "Aadhaar", value: state.maskedAadhaar },
                ]}
              />
              <Button
                type="button"
                variant="ghost"
                size="ghost"
                onClick={() => setConsentOpen(true)}
              >
                Fetch again
              </Button>
            </Card>
          </motion.div>
        )}

        {/* PATH B — OCR (Aadhaar + PAN) */}
        {state.kycPath === "ocr" && (
          <motion.div {...CARD_REVEAL_PROPS} className="flex flex-col gap-3.5">
            <Card className="gap-3 p-4">
              <PickerField
                id="kyc-id-type"
                label="ID document"
                options={ID_TYPES}
                value={state.idType}
                onSelect={handleIdTypeChange}
              />
              <CheckField
                id="kyc-no-pan"
                checked={state.noPan}
                onChange={(noPan) =>
                  onPatch({
                    noPan,
                    panNumber: "",
                    ocrPanUploaded: false,
                    ocrPanPreviewUrl: "",
                    kycStatus:
                      noPan && state.ocrAadhaarUploaded ? "verified" : "idle",
                  })
                }
              >
                No PAN. The customer has signed Form 97 (earlier Form 60).
              </CheckField>
              <div
                className={
                  state.noPan ? "grid gap-2.5" : "grid grid-cols-2 gap-2.5"
                }
              >
                <Button
                  type="button"
                  variant={state.ocrAadhaarUploaded ? "secondary" : "outline"}
                  disabled={scanningDoc !== null}
                  data-step-error-focus={
                    showOcrDocsErr && !state.ocrAadhaarUploaded
                      ? "true"
                      : undefined
                  }
                  onClick={() => handleScanDoc("aadhaar")}
                  className="h-auto min-h-[54px] flex-col gap-1 py-2.5 text-[13px]"
                >
                  {scanningDoc === "aadhaar" ? (
                    <Spinner aria-hidden="true" />
                  ) : state.ocrAadhaarUploaded ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <FileScan size={16} aria-hidden="true" />
                  )}
                  <span>
                    {state.ocrAadhaarUploaded
                      ? `${state.idType} added`
                      : `Scan ${state.idType}`}
                  </span>
                </Button>

                {!state.noPan && (
                <Button
                  type="button"
                  variant={state.ocrPanUploaded ? "secondary" : "outline"}
                  disabled={scanningDoc !== null}
                  data-step-error-focus={
                    showOcrDocsErr && !state.ocrPanUploaded ? "true" : undefined
                  }
                  onClick={() => handleScanDoc("pan")}
                  className="h-auto min-h-[54px] flex-col gap-1 py-2.5 text-[13px]"
                >
                  {scanningDoc === "pan" ? (
                    <Spinner aria-hidden="true" />
                  ) : state.ocrPanUploaded ? (
                    <CheckCircle2 size={16} aria-hidden="true" />
                  ) : (
                    <FileScan size={16} aria-hidden="true" />
                  )}
                  <span>
                    {state.ocrPanUploaded ? "PAN added" : "Scan PAN"}
                  </span>
                </Button>
                )}
              </div>

              {showOcrDocsErr && (
                <FieldError>{errors.ocrDocuments}</FieldError>
              )}

              {(state.ocrAadhaarPreviewUrl || state.ocrPanPreviewUrl) && (
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { src: state.ocrAadhaarPreviewUrl, alt: "Scanned Aadhaar, number masked" },
                    { src: state.ocrPanPreviewUrl, alt: "Scanned PAN card" },
                  ].map(({ src, alt }) =>
                    src ? (
                      <img
                        key={alt}
                        src={src}
                        alt={alt}
                        className="h-auto w-full rounded-sm outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10"
                      />
                    ) : (
                      <span key={alt} />
                    )
                  )}
                </div>
              )}
            </Card>

            {/* Editable OCR Fields */}
            {isOcrExtracted && (
              <Card className="gap-3.5 p-4">
                <h2 className="text-[16px] font-semibold text-foreground">
                  Check the details
                </h2>

                <Field>
                  <FieldLabel htmlFor="ocr-first-name">
                    First name
                  </FieldLabel>
                  <Input
                    id="ocr-first-name"
                    name="firstName"
                    value={state.firstName}
                    onChange={(e) => onPatch({ firstName: e.target.value })}
                    aria-required
                    aria-invalid={showFirstErr || undefined}
                    aria-describedby={showFirstErr ? "ocr-first-name-error" : undefined}
                  />
                  {showFirstErr && <FieldError id="ocr-first-name-error">{errors.firstName}</FieldError>}
                </Field>

                <Field>
                  <FieldLabel htmlFor="ocr-middle-name">
                    Middle name{" "}
                    <span className="font-normal text-muted-foreground">
                      (optional)
                    </span>
                  </FieldLabel>
                  <Input
                    id="ocr-middle-name"
                    name="middleName"
                    value={state.middleName}
                    onChange={(e) => onPatch({ middleName: e.target.value })}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="ocr-last-name">
                    Last name
                  </FieldLabel>
                  <Input
                    id="ocr-last-name"
                    name="lastName"
                    value={state.lastName}
                    onChange={(e) => onPatch({ lastName: e.target.value })}
                    aria-required
                    aria-invalid={showLastErr || undefined}
                    aria-describedby={showLastErr ? "ocr-last-name-error" : undefined}
                  />
                  {showLastErr && <FieldError id="ocr-last-name-error">{errors.lastName}</FieldError>}
                </Field>

                <Field>
                  <FieldLabel htmlFor="ocr-dob">
                    Date of birth
                  </FieldLabel>
                  <Input
                    id="ocr-dob"
                    name="dob"
                    type="date"
                    max={todayIso}
                    min="1930-01-01"
                    value={state.dob}
                    onChange={(e) => onPatch({ dob: e.target.value })}
                    aria-required
                    aria-invalid={showDobErr || undefined}
                    aria-describedby={showDobErr ? "ocr-dob-error" : undefined}
                  />
                  {ageEval.status === "eligible" && (
                    <FieldDescription>{ageEval.message}</FieldDescription>
                  )}
                  {showDobErr && <FieldError id="ocr-dob-error">{errors.dob}</FieldError>}
                </Field>

                <PickerField
                  id="ocr-gender"
                  label="Gender"
                  options={GENDERS}
                  value={state.gender}
                  error={showErrors ? errors.gender : undefined}
                  onSelect={(gender) => onPatch({ gender })}
                />

                  {!state.noPan && (
                  <Field>
                    <FieldLabel htmlFor="ocr-pan">
                      PAN
                    </FieldLabel>
                    <Input
                      id="ocr-pan"
                      name="panNumber"
                      maxLength={10}
                      placeholder="ABCDE1234F"
                      value={state.panNumber}
                      onChange={(e) =>
                        onPatch({ panNumber: e.target.value.toUpperCase() })
                      }
                      aria-required
                      aria-invalid={showPanErr || undefined}
                    aria-describedby={showPanErr ? "ocr-pan-error" : undefined}
                      className="uppercase tabular-nums"
                    />
                    {showPanErr && <FieldError id="ocr-pan-error">{errors.panNumber}</FieldError>}
                  </Field>
                  )}

                <Field>
                  <FieldLabel htmlFor="ocr-id-number">
                    {state.idType} number
                  </FieldLabel>
                  <Input
                    id="ocr-id-number"
                    name="idNumber"
                    autoComplete="off"
                    value={usesAadhaar ? state.maskedAadhaar : state.idNumber}
                    disabled={usesAadhaar}
                    onChange={(e) =>
                      onPatch({ idNumber: e.target.value.toUpperCase() })
                    }
                    aria-required={!usesAadhaar}
                    aria-invalid={
                      (showErrors && Boolean(errors.idNumber)) || undefined
                    }
                    aria-describedby={
                      showErrors && errors.idNumber
                        ? "ocr-id-number-error"
                        : undefined
                    }
                    className="tabular-nums"
                  />
                  {showErrors && errors.idNumber && (
                    <FieldError id="ocr-id-number-error">
                      {errors.idNumber}
                    </FieldError>
                  )}
                </Field>
              </Card>
            )}
          </motion.div>
        )}
      </FieldGroup>

      {/* DigiLocker Consent Drawer */}
      <Drawer open={consentOpen} onOpenChange={setConsentOpen}>
        <DrawerContent>
          <DrawerHeader>
            <DrawerTitle>Fetch from DigiLocker</DrawerTitle>
            <DrawerDescription>
              With the customer&apos;s consent, we get:
            </DrawerDescription>
          </DrawerHeader>
          <ul className="list-disc space-y-1 pb-2 pl-5 text-[14px] text-foreground">
            <li>Aadhaar and photo</li>
            <li>PAN</li>
            <li>Permanent address</li>
          </ul>
          <DrawerFooter>
            <Button
              type="button"
              disabled={state.kycStatus === "fetching"}
              onClick={handleApproveDigiLocker}
            >
              {state.kycStatus === "fetching" ? (
                <>
                  <Spinner data-icon="inline-start" aria-hidden="true" />
                  <span>Fetching…</span>
                </>
              ) : (
                "Approve and fetch"
              )}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="ghost"
              onClick={() => setConsentOpen(false)}
            >
              Cancel
            </Button>
          </DrawerFooter>
        </DrawerContent>
      </Drawer>
    </FieldSet>
  )
}
