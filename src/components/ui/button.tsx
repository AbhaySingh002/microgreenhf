import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const buttonVariants = cva(
  "group/button relative inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full border border-transparent bg-clip-padding whitespace-nowrap transition-[background-color,color,opacity,border-color,box-shadow,transform] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] select-none active:scale-[0.99] disabled:pointer-events-none disabled:cursor-not-allowed aria-disabled:cursor-not-allowed aria-invalid:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[var(--shadow-frost-strong)] backdrop-blur-xl hover:opacity-92 active:opacity-85 disabled:bg-[var(--c-disabled)] disabled:text-muted-foreground disabled:shadow-none aria-disabled:bg-[var(--c-disabled)] aria-disabled:text-muted-foreground",
        secondary:
          "bg-secondary text-secondary-foreground shadow-[var(--shadow-frost)] backdrop-blur-xl hover:shadow-[var(--shadow-frost-hover)] active:opacity-80 disabled:bg-[var(--c-disabled)] disabled:text-muted-foreground disabled:shadow-none aria-disabled:bg-[var(--c-disabled)] aria-disabled:text-muted-foreground",
        outline:
          "bg-card text-foreground shadow-[var(--shadow-frost)] backdrop-blur-xl hover:shadow-[var(--shadow-frost-hover)] active:opacity-85 disabled:opacity-50 aria-disabled:opacity-50",
        ghost:
          "bg-transparent text-muted-foreground hover:bg-secondary hover:text-foreground active:opacity-80 disabled:opacity-50 aria-disabled:opacity-50",
        destructive:
          "bg-[var(--c-danger-bg)] text-[var(--c-danger-fg)] backdrop-blur-xl hover:opacity-90 active:opacity-85 disabled:opacity-50 aria-disabled:opacity-50",
        pill:
          "bg-secondary text-secondary-foreground shadow-[var(--shadow-frost)] backdrop-blur-xl hover:shadow-[var(--shadow-frost-hover)] active:opacity-75",
      },
      size: {
        default:
          "h-[54px] w-full gap-2 px-5 text-[16px] font-semibold has-data-[icon=inline-end]:pe-[18px] has-data-[icon=inline-start]:ps-[18px]",
        ghost:
          "h-[44px] w-full gap-2 px-4 text-[14px] font-medium after:absolute after:-inset-y-0.5 after:inset-x-0 after:content-['']",
        pill:
          "h-auto min-h-[32px] w-auto gap-1.5 px-3 py-1.5 text-[13px] font-semibold after:absolute after:-inset-2 after:content-['']",
        icon:
          "size-10 p-0 after:absolute after:-inset-1 after:content-['']",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
