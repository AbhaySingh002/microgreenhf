"use client"

import * as React from "react"
import { FieldError } from "@/components/ui/field"
import { CONSENT_TEXT, createConsentRecord } from "@/lib/consent"
import type { ConsentPurpose, LeadState } from "@/lib/lead-types"

interface CheckFieldProps {
  id: string
  checked: boolean
  disabled?: boolean
  error?: string
  lang?: string
  onChange: (checked: boolean) => void
  children: React.ReactNode
}

export function CheckField({
  id,
  checked,
  disabled,
  error,
  lang,
  onChange,
  children,
}: CheckFieldProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label
        htmlFor={id}
        className="flex min-h-[44px] cursor-pointer items-start gap-3 py-1 text-[14px] leading-snug text-foreground has-disabled:cursor-default"
      >
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-px size-5 shrink-0 accent-primary"
        />
        <span lang={lang}>{children}</span>
      </label>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  )
}

interface ConsentCheckProps {
  state: LeadState
  purpose: ConsentPurpose
  optional?: boolean
  disabled?: boolean
  error?: string
  onPatch: (patch: Partial<LeadState>) => void
}

/** One purpose, one unticked box, in the customer's language. */
export function ConsentCheck({
  state,
  purpose,
  optional,
  disabled,
  error,
  onPatch,
}: ConsentCheckProps) {
  const text = CONSENT_TEXT[state.consentLanguage]
  return (
    <CheckField
      id={`consent-${purpose}`}
      checked={Boolean(state.consents[purpose])}
      disabled={disabled}
      error={error}
      lang={state.consentLanguage}
      onChange={(checked) =>
        onPatch({
          consents: {
            ...state.consents,
            [purpose]: checked
              ? createConsentRecord(state.consentLanguage)
              : undefined,
          },
        })
      }
    >
      {text[purpose]}
      {optional && (
        <span className="text-muted-foreground"> ({text.optional})</span>
      )}
    </CheckField>
  )
}
