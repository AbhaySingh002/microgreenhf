import { cn } from "@/lib/cn";

/** Geometric MGHF roof-and-foundation vector emblem. */
export function MghfLogo({
  className,
  showWordmark = true,
  inverse = false,
}: {
  className?: string;
  showWordmark?: boolean;
  inverse?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2 select-none", className)}>
      <svg
        width="28"
        height="28"
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          width="28"
          height="28"
          rx="8"
          fill={inverse ? "#FFFFFF" : "#0F3D8A"}
        />
        <path
          d="M6.5 14.5L14 8L21.5 14.5"
          stroke={inverse ? "#0F3D8A" : "#FFFFFF"}
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M9.5 15V20.5H18.5V15"
          stroke={inverse ? "#1D4ED8" : "#93C5FD"}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="14" cy="17.5" r="1.4" fill="#F59E0B" />
      </svg>
      {showWordmark ? (
        <span
          className={cn(
            "text-sm font-bold tracking-tight",
            inverse ? "text-white" : "text-ink"
          )}
        >
          MGHF <span className={inverse ? "text-blue-200 font-medium" : "text-brand font-semibold"}>LOS</span>
        </span>
      ) : null}
    </span>
  );
}
