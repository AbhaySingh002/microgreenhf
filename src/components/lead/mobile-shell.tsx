"use client"

import * as React from "react"
import { useTheme } from "next-themes"
import { Monitor, Moon, Sun } from "lucide-react"
import { cn } from "cn"
import { PhonePortalProvider } from "@/components/lead/phone-portal-context"
import { Toaster } from "@/components/ui/toast"

interface MobileShellProps {
  children: React.ReactNode
}

export function MobileShell({ children }: MobileShellProps) {
  const [portalContainer, setPortalContainer] =
    React.useState<HTMLDivElement | null>(null)
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = React.useState(false)

  React.useEffect(() => {
    setMounted(true)
  }, [])

  const currentTheme = mounted ? theme ?? "system" : "system"

  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center overflow-hidden [background:var(--c-outside-bg)] min-[431px]:gap-3 min-[431px]:p-4">
      <div
        ref={setPortalContainer}
        className={cn(
          "relative flex h-full w-full flex-col overflow-hidden text-foreground [background:var(--c-frost-ambient)]",
          "min-[431px]:h-[min(820px,calc(100dvh-5rem))] min-[431px]:max-w-[390px] min-[431px]:rounded-[36px] min-[431px]:border min-[431px]:border-transparent min-[431px]:shadow-[var(--shadow-frost)]"
        )}
      >
        <PhonePortalProvider container={portalContainer}>
          {children}
          <Toaster timeout={2500} limit={1} />
        </PhonePortalProvider>
      </div>

      {/* Desktop-only theme switcher outside the mobile frame */}
      <div
        role="group"
        aria-label="Appearance"
        className="hidden items-center gap-1 rounded-full border border-transparent bg-card p-1 text-[13px] text-muted-foreground shadow-[var(--shadow-frost)] backdrop-blur-2xl min-[431px]:flex"
      >
        {(
          [
            { id: "light", label: "Light", Icon: Sun },
            { id: "dark", label: "Dark", Icon: Moon },
            { id: "system", label: "Auto", Icon: Monitor },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = currentTheme === id
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTheme(id)}
              aria-pressed={active}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium transition-[background-color,color,box-shadow] duration-150",
                active
                  ? "bg-primary text-primary-foreground shadow-[var(--shadow-frost)]"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              <Icon
                size={14}
                strokeWidth={1.75}
                absoluteStrokeWidth
                aria-hidden="true"
              />
              <span>{label}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
