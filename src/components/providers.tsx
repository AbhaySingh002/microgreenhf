"use client"

import type { ReactNode } from "react"
import { ThemeProvider } from "next-themes"
import { MotionConfig } from "motion/react"

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ThemeProvider>
  )
}
