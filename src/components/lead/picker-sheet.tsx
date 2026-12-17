"use client"

import * as React from "react"
import { Check, ChevronDown, Search } from "lucide-react"
import { cn } from "cn"
import { Button } from "@/components/ui/button"
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/components/ui/input-group"

interface PickerSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  options: readonly string[]
  value: string
  onSelect: (value: string) => void
  searchable?: boolean
  searchPlaceholder?: string
}

export function PickerSheet({
  open,
  onOpenChange,
  title,
  description,
  options,
  value,
  onSelect,
  searchable = options.length > 7,
  searchPlaceholder = "Search",
}: PickerSheetProps) {
  const [query, setQuery] = React.useState("")

  React.useEffect(() => {
    if (!open) setQuery("")
  }, [open])

  const filtered = React.useMemo(() => {
    const clean = query.trim().toLowerCase()
    if (!clean) return options
    return options.filter((opt) => opt.toLowerCase().includes(clean))
  }, [options, query])

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription className={description ? undefined : "sr-only"}>
            {description ?? `Choose one option for ${title.toLowerCase()}.`}
          </DrawerDescription>
        </DrawerHeader>

        {searchable && (
          <Field className="mb-3">
            <FieldLabel htmlFor="picker-search" className="sr-only">
              Search
            </FieldLabel>
            <InputGroup>
              <InputGroupAddon align="inline-start">
                <Search
                  size={18}
                  strokeWidth={1.5}
                  absoluteStrokeWidth
                  aria-hidden="true"
                />
              </InputGroupAddon>
              <InputGroupInput
                id="picker-search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
              />
            </InputGroup>
          </Field>
        )}

        <div className="flex flex-col gap-2">
          {filtered.length === 0 ? (
            <Empty className="gap-2 p-6">
              <EmptyHeader>
                <EmptyTitle className="text-[16px] font-semibold">
                  No matches
                </EmptyTitle>
                <EmptyDescription>
                  Try a different word.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            filtered.map((option) => {
              const selected = value === option
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    onSelect(option)
                    onOpenChange(false)
                  }}
                  className={cn(
                    "flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-lg border py-3.5 ps-4 pe-3.5 text-left text-[16px] font-medium transition-colors duration-150",
                    selected
                      ? "border-primary bg-secondary text-secondary-foreground"
                      : "border-border bg-card text-foreground hover:bg-background"
                  )}
                >
                  <span className="min-w-0 truncate">{option}</span>
                  {selected && (
                    <Check
                      size={20}
                      strokeWidth={2}
                      absoluteStrokeWidth
                      aria-hidden="true"
                      className="shrink-0"
                    />
                  )}
                </button>
              )
            })
          )}
        </div>

        <DrawerFooter>
          <Button
            type="button"
            variant="ghost"
            size="ghost"
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  )
}

interface PickerFieldProps {
  id: string
  label: string
  options: readonly string[]
  value: string
  error?: string
  onSelect: (value: string) => void
}

/** Labelled select trigger that opens a PickerSheet. */
export function PickerField({
  id,
  label,
  options,
  value,
  error,
  onSelect,
}: PickerFieldProps) {
  const [open, setOpen] = React.useState(false)

  return (
    <Field>
      <FieldLabel id={`${id}-label`} htmlFor={id}>
        {label}
      </FieldLabel>
      <button
        id={id}
        type="button"
        aria-haspopup="dialog"
        // Include the button itself so the chosen value is announced too
        aria-labelledby={`${id}-label ${id}`}
        aria-invalid={Boolean(error) || undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        onClick={() => setOpen(true)}
        className={cn(
          "flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-2 rounded-sm border bg-[var(--c-surface-solid)] px-4 py-2.5 text-left text-[16px] backdrop-blur-md transition-colors",
          error ? "border-destructive" : "border-input",
          value ? "font-medium text-foreground" : "text-muted-foreground"
        )}
      >
        <span className="truncate">{value || "Select"}</span>
        <ChevronDown
          size={18}
          strokeWidth={2}
          aria-hidden="true"
          className="shrink-0 text-muted-foreground"
        />
      </button>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}

      <PickerSheet
        open={open}
        onOpenChange={setOpen}
        title={label}
        options={options}
        value={value}
        onSelect={onSelect}
      />
    </Field>
  )
}
