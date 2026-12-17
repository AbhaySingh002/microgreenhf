import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-[52px] w-full min-w-0 rounded-sm border border-input bg-[var(--c-surface-solid)] backdrop-blur-md px-4 text-[16px] font-medium text-foreground transition-colors outline-none placeholder:font-normal placeholder:text-muted-foreground/75 focus-visible:border-primary disabled:cursor-not-allowed disabled:bg-background disabled:text-muted-foreground disabled:opacity-100 read-only:bg-background read-only:text-muted-foreground aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Input }
