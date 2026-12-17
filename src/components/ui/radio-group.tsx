"use client"

import { Radio as RadioPrimitive } from "@base-ui/react/radio"
import { RadioGroup as RadioGroupPrimitive } from "@base-ui/react/radio-group"
import { motion } from "motion/react"
import { cn } from "cn"
import { TAP_FEEDBACK_PROPS } from "@/lib/motion"

function RadioGroup({ className, ...props }: RadioGroupPrimitive.Props) {
  return (
    <RadioGroupPrimitive
      data-slot="radio-group"
      className={cn("grid w-full gap-3", className)}
      {...props}
    />
  )
}

function RadioGroupItem({ className, ...props }: RadioPrimitive.Root.Props) {
  return (
    <RadioPrimitive.Root
      data-slot="radio-group-item"
      className={cn(
        "group/radio-group-item peer relative flex aspect-square size-4 shrink-0 rounded-full border border-input bg-[var(--c-surface-solid)] after:absolute after:-inset-x-3 after:-inset-y-2 focus-visible:border-primary disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground",
        className
      )}
      {...props}
    >
      <RadioPrimitive.Indicator
        data-slot="radio-group-indicator"
        className="flex size-4 items-center justify-center"
      >
        <span className="absolute top-1/2 left-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary-foreground" />
      </RadioPrimitive.Indicator>
    </RadioPrimitive.Root>
  )
}

function RadioCardItem({
  className,
  children,
  ...props
}: RadioPrimitive.Root.Props) {
  return (
    <RadioPrimitive.Root
      data-slot="radio-card-item"
      nativeButton={true}
      render={<motion.button type="button" {...TAP_FEEDBACK_PROPS} />}
      className={cn(
        "flex min-h-[88px] w-full cursor-pointer flex-col items-center justify-center gap-1 rounded-sm border border-transparent bg-card px-2 py-3 text-center text-foreground shadow-[var(--shadow-frost)] backdrop-blur-2xl backdrop-saturate-150 transition-[background-color,border-color,box-shadow] duration-150 select-none hover:shadow-[var(--shadow-frost-hover)] data-checked:border-primary data-checked:bg-[var(--c-surface-strong)] data-checked:shadow-[var(--shadow-frost-hover)]",
        className
      )}
      {...props}
    >
      {children}
    </RadioPrimitive.Root>
  )
}

export { RadioGroup, RadioGroupItem, RadioCardItem }
