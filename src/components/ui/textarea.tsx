import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex min-h-[84px] w-full resize-none rounded-md border border-input bg-[var(--c-surface-solid)] backdrop-blur-md px-4 py-3 text-[16px] font-medium text-foreground transition-colors outline-none placeholder:font-normal placeholder:text-muted-foreground/75 focus-visible:border-primary disabled:cursor-not-allowed disabled:bg-background disabled:text-muted-foreground disabled:opacity-100 read-only:bg-background read-only:text-muted-foreground aria-invalid:border-destructive",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
