import * as React from "react"

export interface SummaryRowItem {
  label: string
  value: React.ReactNode
}

export function SummaryRows({ items }: { items: readonly SummaryRowItem[] }) {
  return (
    <div className="flex flex-col">
      {items.map((item) => (
        <div
          key={item.label}
          className="flex items-start justify-between gap-3 border-b border-border py-2.5 text-[14px] last:border-b-0"
        >
          <span className="shrink-0 text-muted-foreground">{item.label}</span>
          <b className="min-w-0 text-right font-semibold break-words text-foreground tabular-nums">
            {item.value}
          </b>
        </div>
      ))}
    </div>
  )
}
