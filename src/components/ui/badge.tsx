import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const badgeVariants = cva(
  "group/badge inline-flex w-fit shrink-0 items-center justify-center gap-1.5 rounded-full border border-transparent px-3 py-[7px] text-[13px] leading-none font-semibold whitespace-nowrap [&>svg]:pointer-events-none [&>svg]:size-4!",
  {
    variants: {
      variant: {
        default:
          "bg-secondary text-secondary-foreground shadow-[var(--shadow-frost)] backdrop-blur-xl",
        verified:
          "bg-secondary text-secondary-foreground shadow-[var(--shadow-frost)] backdrop-blur-xl",
        warn: "bg-[var(--c-warn-bg)] text-[var(--c-warn-fg)] backdrop-blur-md",
        danger: "bg-[var(--c-danger-bg)] text-[var(--c-danger-fg)] backdrop-blur-md",
        info: "bg-[var(--c-info-bg)] text-[var(--c-info-fg)] backdrop-blur-md",
        neutral:
          "bg-card text-muted-foreground shadow-[var(--shadow-frost)] backdrop-blur-xl",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
