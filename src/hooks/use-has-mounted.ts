"use client"

import * as React from "react"

export function useHasMounted(): boolean {
  const [hasMounted, setHasMounted] = React.useState(false)

  React.useEffect(() => {
    setHasMounted(true)
  }, [])

  return hasMounted
}
