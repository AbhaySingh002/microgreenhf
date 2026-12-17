import { cn } from "cn"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("h-4 animate-pulse rounded-full bg-border", className)}
      {...props}
    />
  )
}

export { Skeleton }
