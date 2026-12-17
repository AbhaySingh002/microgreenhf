"use client"

import * as React from "react"
import { ChevronLeft, WifiOff } from "lucide-react"
import { motion } from "motion/react"
import { cn } from "cn"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { STEP_REVEAL_PROPS } from "@/lib/motion"
import type { StepId } from "@/lib/lead-types"

interface WizardChromeProps {
  stepId: StepId
  stepIndex: number
  totalSteps: number
  title: string
  helper?: string
  ctaLabel: string
  isSubmitting?: boolean
  isOffline?: boolean
  onBack: () => void
  onContinue: () => void
  children: React.ReactNode
}

export function WizardChrome({
  stepId,
  stepIndex,
  totalSteps,
  title,
  helper,
  ctaLabel,
  isSubmitting = false,
  isOffline = false,
  onBack,
  onContinue,
  children,
}: WizardChromeProps) {
  const scrollRef = React.useRef<HTMLElement>(null)
  const headingRef = React.useRef<HTMLHeadingElement>(null)

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0
    }
    document.title = `${title} – MGHF Field App`
    headingRef.current?.focus({ preventScroll: true })
  }, [stepIndex, title])

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (isSubmitting) return
    onContinue()
  }

  return (
    <>
      <header className="flex min-h-[56px] shrink-0 items-center gap-3 border-b border-border bg-[var(--c-frost-bar)] px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-2.5 backdrop-blur-2xl backdrop-saturate-150">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Back"
          onClick={onBack}
        >
          <ChevronLeft
            size={20}
            strokeWidth={2}
            absoluteStrokeWidth
            aria-hidden="true"
            className="-translate-x-px"
          />
        </Button>

        <div
          className="flex flex-1 gap-1.5"
          role="progressbar"
          aria-label="Step progress"
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-valuenow={stepIndex + 1}
          aria-valuetext={`Step ${stepIndex + 1} of ${totalSteps}`}
        >
          {Array.from({ length: totalSteps }, (_, idx) => (
            <span
              key={idx}
              className={cn(
                "h-[5px] flex-1 rounded-full transition-colors duration-200",
                idx <= stepIndex ? "bg-primary" : "bg-[var(--c-disabled)]"
              )}
            />
          ))}
        </div>
      </header>

      {isOffline && (
        <div className="shrink-0 px-5 pt-2 pb-1">
          <Badge variant="warn">
            <WifiOff
              size={16}
              strokeWidth={2}
              absoluteStrokeWidth
              aria-hidden="true"
            />
            <span>Offline. Saved on this device.</span>
          </Badge>
        </div>
      )}

      <form
        noValidate
        onSubmit={handleFormSubmit}
        className="flex min-h-0 flex-1 flex-col"
      >
        <main
          ref={scrollRef}
          className="flex-1 overflow-y-auto overscroll-contain scroll-pt-4 scroll-pb-10 px-5 pt-2 pb-10 [mask-image:linear-gradient(to_bottom,#000_calc(100%-2.5rem),transparent)]"
        >
          <motion.div key={stepId} {...STEP_REVEAL_PROPS}>
            <h1
              ref={headingRef}
              tabIndex={-1}
              className="type-title mt-3 text-foreground outline-none"
            >
              {title}
            </h1>
            {helper && (
              <p className="type-body mt-1 text-muted-foreground">{helper}</p>
            )}

            <div className="mt-4 flex flex-col gap-3.5">{children}</div>
          </motion.div>
        </main>

        <footer className="shrink-0 px-5 pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <Button type="submit" aria-disabled={isSubmitting || undefined}>
            {isSubmitting ? (
              <>
                <Spinner data-icon="inline-start" aria-hidden="true" />
                <span>Creating lead…</span>
              </>
            ) : (
              ctaLabel
            )}
          </Button>
        </footer>
      </form>
    </>
  )
}
