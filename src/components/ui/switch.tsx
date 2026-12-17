"use client"

import { Switch as SwitchPrimitive } from "@base-ui/react/switch"
import { cn } from "cn"

function Switch({
  className,
  ...props
}: SwitchPrimitive.Root.Props) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        "peer group/switch relative inline-flex h-[30px] w-[50px] shrink-0 cursor-pointer items-center rounded-full border-0 bg-[var(--c-disabled)] transition-colors duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] outline-none after:absolute after:-inset-2.5 after:content-[''] data-checked:bg-primary data-disabled:cursor-not-allowed data-disabled:opacity-50",
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className="pointer-events-none block size-6 translate-x-[3px] rounded-full bg-[var(--c-knob-off)] transition-[transform,background-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] data-checked:translate-x-[23px] data-checked:bg-primary-foreground"
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
