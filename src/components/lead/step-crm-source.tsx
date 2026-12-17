"use client"

import * as React from "react"
import { Clock, Flame, Snowflake } from "lucide-react"
import { motion } from "motion/react"
import { PickerField, PickerSheet } from "@/components/lead/picker-sheet"
import { Button } from "@/components/ui/button"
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
import { RadioCardItem, RadioGroup } from "@/components/ui/radio-group"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  BRANCH_DIRECTORY,
  DEFAULT_BRANCH,
  getLocalDateIso,
  LEAD_SOURCES,
  LEAD_TEMPERATURES,
  PARTNERS,
  SOURCES_REQUIRING_PARTNER,
} from "@/lib/lead-config"
import { calculateDistanceFromBranchKm } from "@/lib/lead-validation"
import { CARD_REVEAL_PROPS } from "@/lib/motion"
import type {
  LeadState,
  LeadTemperature,
  LeadValidationErrors,
} from "@/lib/lead-types"

interface StepCrmSourceProps {
  state: LeadState
  errors: LeadValidationErrors
  showErrors: boolean
  onPatch: (patch: Partial<LeadState>) => void
}

const TEMP_ICONS = {
  Hot: Flame,
  Warm: Clock,
  Cold: Snowflake,
} as const

export function StepCrmSource({
  state,
  errors,
  showErrors,
  onPatch,
}: StepCrmSourceProps) {
  const [branchOpen, setBranchOpen] = React.useState(false)

  const todayIso = getLocalDateIso(0)
  const isPrimary = state.leadMode === "primary"
  const requiresFollowUp =
    state.leadType === "Warm" || state.leadType === "Cold"
  const requiresPartner = SOURCES_REQUIRING_PARTNER.includes(state.sourceOfLead)

  const liveDistanceKm = isPrimary
    ? calculateDistanceFromBranchKm(state)
    : null

  const showTempErr = showErrors && Boolean(errors.leadType)
  const showFollowUpErr = showErrors && Boolean(errors.followUpDate)
  const showSourceErr = showErrors && Boolean(errors.sourceOfLead)

  const handleTemperatureChange = (val: unknown) => {
    const next = val as LeadTemperature
    if (!next) return
    onPatch({
      leadType: next,
      followUpDate:
        next === "Hot"
          ? todayIso
          : state.followUpDate && state.followUpDate >= todayIso
            ? state.followUpDate
            : "",
    })
  }

  const handleBranchSelect = (branchName: string) => {
    const matched =
      BRANCH_DIRECTORY.find((item) => item.name === branchName) ?? DEFAULT_BRANCH
    const nextState: LeadState = {
      ...state,
      branchCode: matched.code,
      branchName: matched.name,
      branchAutoMapped: matched.code === DEFAULT_BRANCH.code,
    }
    const distanceKm = isPrimary
      ? calculateDistanceFromBranchKm(nextState)
      : null

    onPatch({
      branchCode: matched.code,
      branchName: matched.name,
      branchAutoMapped: matched.code === DEFAULT_BRANCH.code,
      distanceKm,
    })
  }

  const handleSourceChange = (vals: string[]) => {
    const next = vals[0] ?? ""
    if (!next) return
    const needsPartner = SOURCES_REQUIRING_PARTNER.includes(next)
    onPatch({
      sourceOfLead: next,
      partnerName: needsPartner ? state.partnerName : "",
    })
  }

  return (
    <FieldSet>
      <FieldLegend className="sr-only">
        Priority and source
      </FieldLegend>

      <FieldGroup>
        {/* Lead Type + Follow-up Date */}
        <Card className="gap-3.5 p-4">
          <Field>
            <FieldLabel>
              Priority
            </FieldLabel>
            <RadioGroup
              value={state.leadType}
              onValueChange={handleTemperatureChange}
              className="grid-cols-3 gap-2"
              aria-label="Priority"
            >
              {LEAD_TEMPERATURES.map(({ value, label, hint }) => {
                const Icon = TEMP_ICONS[value]
                return (
                  <RadioCardItem
                    key={value}
                    value={value}
                    data-step-error-focus={
                      showTempErr && value === "Hot" ? "true" : undefined
                    }
                  >
                    <Icon size={18} strokeWidth={2} aria-hidden="true" />
                    <span className="text-[14px] font-semibold">{label}</span>
                    <span className="text-[12px] text-muted-foreground">
                      {hint}
                    </span>
                  </RadioCardItem>
                )
              })}
            </RadioGroup>
            {showTempErr && <FieldError>{errors.leadType}</FieldError>}
          </Field>

          {requiresFollowUp && (
            <Field>
              <FieldLabel htmlFor="lead-followup-date">Follow-up date</FieldLabel>
              <Input
                id="lead-followup-date"
                name="followUpDate"
                type="date"
                min={todayIso}
                value={state.followUpDate}
                onChange={(e) => onPatch({ followUpDate: e.target.value })}
                aria-required
                aria-invalid={showFollowUpErr || undefined}
                aria-describedby={
                  showFollowUpErr ? "lead-followup-error" : undefined
                }
              />
              {showFollowUpErr && (
                <FieldError id="lead-followup-error">
                  {errors.followUpDate}
                </FieldError>
              )}
            </Field>
          )}
        </Card>

        {/* Auto-Mapped Branch + Primary Distance Badge */}
        <Card className="flex-row items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="text-[13px] text-muted-foreground">Branch</p>
            <p className="text-[16px] font-semibold text-foreground">
              {state.branchName}
            </p>
            {liveDistanceKm !== null && (
              <p className="text-[13px] text-muted-foreground tabular-nums">
                {liveDistanceKm.toFixed(2)} km away
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="outline"
            size="pill"
            aria-label="Change branch"
            onClick={() => setBranchOpen(true)}
          >
            Change
          </Button>
        </Card>

        {/* Source of Lead & Conditional Partner */}
        <Card className="gap-3.5 p-4">
          <Field>
            <FieldLabel>
              Source
            </FieldLabel>
            <ToggleGroup
              variant="chip"
              value={state.sourceOfLead ? [state.sourceOfLead] : []}
              onValueChange={handleSourceChange}
              aria-label="Source"
            >
              {LEAD_SOURCES.map((source) => (
                <ToggleGroupItem
                  key={source}
                  value={source}
                  data-step-error-focus={
                    showSourceErr && source === LEAD_SOURCES[0]
                      ? "true"
                      : undefined
                  }
                  className="min-h-[40px]"
                >
                  {source}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            {showSourceErr && <FieldError>{errors.sourceOfLead}</FieldError>}
          </Field>

          {requiresPartner && (
            <motion.div {...CARD_REVEAL_PROPS}>
              <PickerField
                id="crm-partner"
                label={`${state.sourceOfLead} partner`}
                options={PARTNERS}
                value={state.partnerName}
                error={showErrors ? errors.partnerName : undefined}
                onSelect={(partnerName) => onPatch({ partnerName })}
              />
            </motion.div>
          )}
        </Card>
      </FieldGroup>

      <PickerSheet
        open={branchOpen}
        onOpenChange={setBranchOpen}
        title="Branch"
        options={BRANCH_DIRECTORY.map((item) => item.name)}
        value={state.branchName}
        onSelect={handleBranchSelect}
      />
    </FieldSet>
  )
}
