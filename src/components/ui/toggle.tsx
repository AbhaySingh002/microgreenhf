"use client"

import { Toggle as TogglePrimitive } from "@base-ui/react/toggle"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const toggleVariants = cva(
  "group/toggle relative inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-full whitespace-nowrap transition-[background-color,color,border-color,box-shadow,opacity,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] select-none active:scale-[0.99] disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-transparent text-foreground hover:bg-secondary",
        chip:
          "min-h-[44px] border border-transparent bg-card px-4 py-2 text-[14px] font-medium text-foreground shadow-[var(--shadow-frost)] backdrop-blur-xl hover:shadow-[var(--shadow-frost-hover)] data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:shadow-[var(--shadow-frost-strong)] data-pressed:hover:bg-primary",
        segment:
          "h-[38px] min-w-0 flex-1 border-0 bg-transparent px-1.5 text-center text-[14px] font-semibold text-muted-foreground after:absolute after:-inset-y-1.5 after:inset-x-0 after:content-[''] hover:text-foreground data-pressed:bg-[var(--c-segment-active)] data-pressed:text-foreground data-pressed:shadow-[var(--shadow-frost)] data-pressed:backdrop-blur-xl data-pressed:hover:bg-[var(--c-segment-active)]",
      },
      size: {
        default: "",
        sm: "",
        lg: "",
      },
    },
    defaultVariants: {
      variant: "chip",
      size: "default",
    },
  }
)

function Toggle({
  className,
  variant = "chip",
  size = "default",
  ...props
}: TogglePrimitive.Props & VariantProps<typeof toggleVariants>) {
  return (
    <TogglePrimitive
      data-slot="toggle"
      className={cn(toggleVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Toggle, toggleVariants }
