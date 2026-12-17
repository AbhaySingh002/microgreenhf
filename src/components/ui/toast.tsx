"use client"

import * as React from "react"
import { Toast as ToastPrimitive } from "@base-ui/react/toast"
import { cn } from "cn"
import { usePhonePortalContainer } from "@/components/lead/phone-portal-context"

const toast = ToastPrimitive.createToastManager()

function ToastProvider({ ...props }: ToastPrimitive.Provider.Props) {
  return <ToastPrimitive.Provider {...props} />
}

function ToastPortal({ ...props }: ToastPrimitive.Portal.Props) {
  return <ToastPrimitive.Portal data-slot="toast-portal" {...props} />
}

function ToastViewport({
  className,
  scoped = false,
  ...props
}: ToastPrimitive.Viewport.Props & { scoped?: boolean }) {
  return (
    <ToastPrimitive.Viewport
      data-slot="toast-viewport"
      role="status"
      aria-live="polite"
      className={cn(
        scoped ? "absolute" : "fixed",
        "pointer-events-none inset-x-4 bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] z-40 mx-auto flex w-auto max-w-[350px] justify-center outline-none",
        className
      )}
      {...props}
    />
  )
}

function Toast({ className, ...props }: ToastPrimitive.Root.Props) {
  return (
    <ToastPrimitive.Root
      data-slot="toast"
      className={cn(
        "pointer-events-auto rounded-full bg-primary px-5 py-3 text-[14px] font-medium text-primary-foreground shadow-[var(--shadow-frost)] transition-[transform,opacity] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] outline-none select-none data-ending-style:translate-y-2 data-ending-style:opacity-0 data-starting-style:translate-y-2 data-starting-style:opacity-0",
        className
      )}
      {...props}
    />
  )
}

function ToastContent({ className, ...props }: ToastPrimitive.Content.Props) {
  return (
    <ToastPrimitive.Content
      data-slot="toast-content"
      className={cn("flex items-center justify-center gap-2", className)}
      {...props}
    />
  )
}

function ToastTitle({ className, ...props }: ToastPrimitive.Title.Props) {
  return (
    <ToastPrimitive.Title
      data-slot="toast-title"
      className={cn("text-[14px] font-medium", className)}
      {...props}
    />
  )
}

function ToastDescription({
  className,
  ...props
}: ToastPrimitive.Description.Props) {
  return (
    <ToastPrimitive.Description
      data-slot="toast-description"
      className={cn("text-[13px] opacity-85", className)}
      {...props}
    />
  )
}

function ToastList() {
  const { toasts } = ToastPrimitive.useToastManager()

  return toasts.map((toastItem) => (
    <Toast key={toastItem.id} toast={toastItem}>
      <ToastContent>
        <ToastTitle />
        {toastItem.description ? <ToastDescription /> : null}
      </ToastContent>
    </Toast>
  ))
}

function Toaster({
  children,
  toastManager = toast,
  ...props
}: ToastPrimitive.Provider.Props) {
  const portalContainer = usePhonePortalContainer()

  return (
    <ToastProvider toastManager={toastManager} {...props}>
      {children}
      <ToastPortal container={portalContainer}>
        <ToastViewport scoped={portalContainer !== null}>
          <ToastList />
        </ToastViewport>
      </ToastPortal>
    </ToastProvider>
  )
}

const createToastManager = ToastPrimitive.createToastManager
const useToastManager = ToastPrimitive.useToastManager

export {
  Toaster,
  Toast,
  ToastContent,
  ToastDescription,
  ToastPortal,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  createToastManager,
  toast,
  useToastManager,
}
