"use client"

import * as React from "react"

const PhonePortalContext = React.createContext<HTMLElement | null>(null)

export function PhonePortalProvider({
  container,
  children,
}: {
  container: HTMLElement | null
  children: React.ReactNode
}) {
  return (
    <PhonePortalContext.Provider value={container}>
      {children}
    </PhonePortalContext.Provider>
  )
}

export function usePhonePortalContainer(): HTMLElement | null {
  return React.useContext(PhonePortalContext)
}
