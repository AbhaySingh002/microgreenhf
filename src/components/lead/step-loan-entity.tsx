"use client"

import { Info } from "lucide-react"
import { motion } from "motion/react"
import { PickerField } from "@/components/lead/picker-sheet"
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
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  getCategoriesForProduct,
  getPurposesForProduct,
  LOAN_PRODUCTS,
} from "@/lib/lead-config"
import {
  formatIndianDigits,
  formatIndianWords,
  getTicketBandHint,
} from "@/lib/lead-validation"
import { CARD_REVEAL_PROPS } from "@/lib/motion"
import type {
  CustomerType,
  LeadState,
  LeadValidationErrors,
} from "@/lib/lead-types"
import { cn } from "cn"

const QUICK_AMOUNT_PRESETS = [
  { label: "₹3L", value: 300_000 },
  { label: "₹5L", value: 500_000 },
  { label: "₹10L", value: 1_000_000 },
  { label: "₹15L", value: 1_500_000 },
  { label: "₹25L", value: 2_500_000 },
] as const

interface StepLoanEntityProps {
  state: LeadState
  errors: LeadValidationErrors
  showErrors: boolean
  onPatch: (patch: Partial<LeadState>) => void
}

export function StepLoanEntity({
  state,
  errors,
  showErrors,
  onPatch,
}: StepLoanEntityProps) {
  const indianWords = formatIndianWords(state.amount)
  const ticketHint = getTicketBandHint(state.amount)

  const showAmountErr = showErrors && Boolean(errors.amount)
  const showEntityErr = showErrors && Boolean(errors.entityName)

  const handleProductSelect = (product: string) => {
    const nextCategories = getCategoriesForProduct(product)
    const nextPurposes = getPurposesForProduct(product)
    onPatch({
      loanProduct: product,
      loanCategory: nextCategories.includes(state.loanCategory)
        ? state.loanCategory
        : "",
      loanPurpose: nextPurposes.includes(state.loanPurpose)
        ? state.loanPurpose
        : "",
    })
  }

  const handleAmountChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, "").slice(0, 9)
    const parsed = digitsOnly ? Number(digitsOnly) : 0
    onPatch({
      amountInput: digitsOnly ? formatIndianDigits(parsed) : "",
      amount: parsed,
    })
  }

  const handleAmountPreset = (preset: number) => {
    onPatch({
      amountInput: formatIndianDigits(preset),
      amount: preset,
    })
  }

  const handleCustomerTypeChange = (vals: string[]) => {
    const next = vals[0] as CustomerType | undefined
    if (!next) return
    onPatch({
      customerType: next,
      entityName: next === "Individual" ? "" : state.entityName,
    })
  }

  return (
    <FieldSet>
      <FieldLegend className="sr-only">
        Loan details
      </FieldLegend>
      <FieldGroup>
        {/* Cascading Product, Category & Purpose */}
        <Card className="gap-3.5 p-4">
          <PickerField
            id="loan-product"
            label="Loan product"
            options={LOAN_PRODUCTS}
            value={state.loanProduct}
            error={showErrors ? errors.loanProduct : undefined}
            onSelect={handleProductSelect}
          />

          {state.loanProduct && (
            <motion.div
              {...CARD_REVEAL_PROPS}
              className="flex flex-col gap-3.5"
            >
              <PickerField
                id="loan-category"
                label="Category"
                options={getCategoriesForProduct(state.loanProduct)}
                value={state.loanCategory}
                error={showErrors ? errors.loanCategory : undefined}
                onSelect={(loanCategory) => onPatch({ loanCategory })}
              />
              <PickerField
                id="loan-purpose"
                label="Purpose"
                options={getPurposesForProduct(state.loanProduct)}
                value={state.loanPurpose}
                error={showErrors ? errors.loanPurpose : undefined}
                onSelect={(loanPurpose) => onPatch({ loanPurpose })}
              />
            </motion.div>
          )}
        </Card>

        {/* Requested Loan Amount + Indian Words + Ticket Band */}
        <Card className="gap-3 p-4">
          <Field>
            <FieldLabel htmlFor="requested-loan-amount">
              Loan amount
            </FieldLabel>

            <InputGroup>
              <InputGroupAddon align="inline-start" className="font-semibold text-foreground">
                ₹
              </InputGroupAddon>
              <InputGroupInput
                id="requested-loan-amount"
                name="requestedLoanAmount"
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="5,00,000"
                value={state.amountInput}
                onChange={(e) => handleAmountChange(e.target.value)}
                aria-required
                aria-invalid={showAmountErr || undefined}
                aria-describedby="loan-amount-words loan-amount-error"
                className="text-[18px] font-semibold tabular-nums"
              />
            </InputGroup>

            {/* Quick Ticket Chips */}
            <div
              className="flex flex-wrap gap-1.5 pt-1"
              role="group"
              aria-label="Common amounts"
            >
              {QUICK_AMOUNT_PRESETS.map((preset) => {
                const selected = state.amount === preset.value
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => handleAmountPreset(preset.value)}
                    aria-pressed={selected}
                    className={cn(
                      "min-h-[40px] cursor-pointer rounded-full border px-3 text-[13px] font-medium transition-colors",
                      selected
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-transparent bg-secondary text-secondary-foreground shadow-[var(--shadow-frost)] hover:shadow-[var(--shadow-frost-hover)]"
                    )}
                  >
                    {preset.label}
                  </button>
                )
              })}
            </div>

            {/* Live Indian Words & Soft Ticket-Band Hint */}
            <div
              id="loan-amount-words"
              role="status"
              aria-live="polite"
              className="mt-1 flex flex-col gap-1"
            >
              {indianWords && (
                <p className="text-[13px] text-muted-foreground">
                  {indianWords}
                </p>
              )}
              {ticketHint.tone === "warn" && (
                <p className="flex items-center gap-1.5 text-[13px] font-medium text-[var(--c-warn-fg)]">
                  <Info size={14} strokeWidth={2} aria-hidden="true" />
                  <span>{ticketHint.message}</span>
                </p>
              )}
            </div>

            {showAmountErr && (
              <FieldError id="loan-amount-error">{errors.amount}</FieldError>
            )}
          </Field>
        </Card>

        {/* Customer Type & Conditional Entity / Firm Name */}
        <Card className="gap-3 p-4">
          <Field>
            <FieldLabel>
              Customer type
            </FieldLabel>
            <ToggleGroup
              variant="segment"
              value={[state.customerType]}
              onValueChange={handleCustomerTypeChange}
              aria-label="Customer type"
            >
              <ToggleGroupItem value="Individual" className="min-h-[42px] flex-1">
                Individual
              </ToggleGroupItem>
              <ToggleGroupItem
                value="Non-Individual"
                className="min-h-[42px] flex-1"
              >
                Non-Individual
              </ToggleGroupItem>
            </ToggleGroup>
          </Field>

          {state.customerType === "Non-Individual" && (
            <motion.div {...CARD_REVEAL_PROPS}>
              <Field>
                <FieldLabel htmlFor="entity-firm-name">
                  Firm name
                </FieldLabel>
                <Input
                  id="entity-firm-name"
                  name="entityName"
                  type="text"
                  autoComplete="organization"
                  placeholder="e.g. Sharma Kirana Enterprises"
                  value={state.entityName}
                  onChange={(e) => onPatch({ entityName: e.target.value })}
                  aria-required
                  aria-invalid={showEntityErr || undefined}
                  aria-describedby={
                    showEntityErr ? "entity-firm-error" : undefined
                  }
                />
                {showEntityErr && (
                  <FieldError id="entity-firm-error">
                    {errors.entityName}
                  </FieldError>
                )}
              </Field>
            </motion.div>
          )}
        </Card>
      </FieldGroup>
    </FieldSet>
  )
}
