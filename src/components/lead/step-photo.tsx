"use client"

import * as React from "react"
import {
  Camera,
  CheckCircle2,
  Eye,
  RotateCcw,
  ShieldCheck,
} from "lucide-react"
import { motion, useReducedMotion } from "motion/react"
import { ConsentCheck } from "@/components/lead/check-field"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { generateMockLeadId, OFFICER } from "@/lib/lead-config"
import {
  calculateDistanceFromBranchKm,
  formatCustomerFullName,
} from "@/lib/lead-validation"
import { CARD_REVEAL_PROPS, EASE_OUT } from "@/lib/motion"
import type { LeadState, LeadValidationErrors } from "@/lib/lead-types"

interface StepPhotoProps {
  state: LeadState
  errors: LeadValidationErrors
  showErrors: boolean
  onPatch: (patch: Partial<LeadState>) => void
}

type CapturePhase = "idle" | "checking" | "ready"

/** DD:MM:YYYY HH:MM:SS, the stamp format in RBI's digital KYC process. */
function formatStamp(date: Date): string {
  const two = (n: number) => String(n).padStart(2, "0")
  return (
    [two(date.getDate()), two(date.getMonth() + 1), date.getFullYear()].join(":") +
    " " +
    [date.getHours(), date.getMinutes(), date.getSeconds()].map(two).join(":")
  )
}

/** Square crop of the live frame with the evidence lines burned in. */
function drawStampedPhoto(
  video: HTMLVideoElement,
  lines: readonly string[]
): string | null {
  const side = Math.min(video.videoWidth, video.videoHeight)
  const canvas = document.createElement("canvas")
  canvas.width = 720
  canvas.height = 720
  const ctx = canvas.getContext("2d")
  if (!ctx || side === 0) return null
  ctx.drawImage(
    video,
    (video.videoWidth - side) / 2,
    (video.videoHeight - side) / 2,
    side,
    side,
    0,
    0,
    720,
    720
  )
  const bandHeight = lines.length * 28 + 16
  ctx.fillStyle = "rgba(0, 0, 0, 0.65)"
  ctx.fillRect(0, 720 - bandHeight, 720, bandHeight)
  ctx.fillStyle = "#fff"
  ctx.font = "20px system-ui, sans-serif"
  lines.forEach((line, index) =>
    ctx.fillText(line, 16, 720 - bandHeight + 30 + index * 28, 688)
  )
  return canvas.toDataURL("image/jpeg", 0.85)
}

function getPosition(): Promise<GeolocationPosition> {
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(resolve, reject, {
      enableHighAccuracy: true,
      timeout: 15_000,
      maximumAge: 0,
    })
  )
}

export function StepPhoto({
  state,
  errors,
  showErrors,
  onPatch,
}: StepPhotoProps) {
  const prefersReducedMotion = useReducedMotion()
  const videoRef = React.useRef<HTMLVideoElement | null>(null)
  const streamRef = React.useRef<MediaStream | null>(null)
  const positionRef = React.useRef<GeolocationPosition | null>(null)
  // Bumped on cancel and unmount, so a late permission answer is ignored
  const attemptRef = React.useRef(0)

  const [cameraActive, setCameraActive] = React.useState(false)
  const [phase, setPhase] = React.useState<CapturePhase>("idle")
  const [captureError, setCaptureError] = React.useState("")

  const stopCapture = React.useCallback(() => {
    attemptRef.current += 1
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setCameraActive(false)
    setPhase("idle")
  }, [])

  React.useEffect(() => stopCapture, [stopCapture])

  // The <video> only mounts once the camera is active, so attach the stream here
  React.useEffect(() => {
    if (cameraActive && videoRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [cameraActive])

  const failCapture = (message: string) => {
    stopCapture()
    setCaptureError(message)
  }

  const handleOpenCamera = async () => {
    setCaptureError("")
    if (!navigator.mediaDevices || !navigator.geolocation) {
      setCaptureError("This browser can't use the camera and location.")
      return
    }

    const attempt = ++attemptRef.current
    setPhase("checking")

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1280 },
          height: { ideal: 1280 },
        },
        audio: false,
      })
      if (attempt !== attemptRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      streamRef.current = stream
      setCameraActive(true)
    } catch {
      if (attempt !== attemptRef.current) return
      failCapture(
        "We can't open the camera. Allow camera access in your browser, then try again."
      )
      return
    }

    try {
      const position = await getPosition()
      if (attempt !== attemptRef.current) return
      positionRef.current = position
      setPhase("ready")
    } catch {
      if (attempt !== attemptRef.current) return
      failCapture(
        "We can't get your location. Turn on location, then try again."
      )
    }
  }

  const handleTakePhoto = () => {
    const position = positionRef.current
    if (!videoRef.current || !position) return

    const { latitude: lat, longitude: lng } = position.coords
    const leadId = state.leadId || generateMockLeadId()
    const now = new Date()
    const dataUrl = drawStampedPhoto(videoRef.current, [
      `${leadId} | ${OFFICER.name} (${OFFICER.code})`,
      `${lat.toFixed(6)}, ${lng.toFixed(6)} | ${formatStamp(now)}`,
    ])
    if (!dataUrl) {
      failCapture("The camera wasn't ready. Try again.")
      return
    }

    stopCapture()
    onPatch({
      leadId,
      photoCaptured: true,
      photoDataUrl: dataUrl,
      photoLat: lat,
      photoLng: lng,
      photoCapturedAt: now.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
      }),
      livelinessVerified: true,
      distanceKm: calculateDistanceFromBranchKm({
        ...state,
        photoLat: lat,
        photoLng: lng,
      }),
    })
  }

  const handleRetake = () => {
    clearPhoto()
    void handleOpenCamera()
  }

  const clearPhoto = (extra: Partial<LeadState> = {}) =>
    onPatch({
      photoCaptured: false,
      photoDataUrl: null,
      photoLat: null,
      photoLng: null,
      photoCapturedAt: "",
      livelinessVerified: false,
      ...extra,
    })

  const customerName =
    state.customerType === "Non-Individual" && state.entityName.trim()
      ? state.entityName.trim()
      : formatCustomerFullName(
          state.firstName,
          state.middleName,
          state.lastName
        ) || "Customer"

  const showPhotoErr = showErrors && Boolean(errors.photo)

  return (
    <div className="flex flex-col gap-3.5">
      <Card className="p-4">
        <ConsentCheck
          state={state}
          purpose="photo_location"
          error={showErrors ? errors.consentPhoto : undefined}
          onPatch={(patch) => {
            if (patch.consents?.photo_location) return onPatch(patch)
            // Withdrawing consent also removes the photo and location
            stopCapture()
            clearPhoto(patch)
          }}
        />
      </Card>

      {state.consents.photo_location && (
      <Card className="items-center gap-3.5 p-5 text-center">
        {/* Live Camera Viewfinder or Captured Result */}
        {state.photoCaptured ? (
          <motion.div
            {...CARD_REVEAL_PROPS}
            className="flex w-full flex-col items-center gap-3"
          >
            <div className="relative aspect-square w-full max-w-[260px] overflow-hidden rounded-sm bg-secondary outline outline-1 -outline-offset-1 outline-black/10 dark:outline-white/10">
              <img
                src={state.photoDataUrl ?? ""}
                alt={`Photo of ${customerName}`}
                className="size-full object-cover"
              />
            </div>

            <Badge variant="verified" className="gap-1.5">
              <ShieldCheck size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Taken live with location</span>
            </Badge>

            <Button
              type="button"
              variant="outline"
              onClick={handleRetake}
              className="mt-1"
            >
              <RotateCcw data-icon="inline-start" size={16} aria-hidden="true" />
              <span>Retake photo</span>
            </Button>
          </motion.div>
        ) : (
          <div className="flex w-full flex-col items-center gap-3">
            {/* Circular/Square Camera Frame */}
            <div className="relative flex aspect-square w-full max-w-[240px] flex-col items-center justify-center overflow-hidden rounded-full border-2 border-dashed border-input bg-secondary/45">
              {cameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  muted
                  playsInline
                  className="size-full scale-x-[-1] object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 px-4 text-center">
                  <div className="flex size-14 items-center justify-center rounded-full bg-card shadow-[var(--shadow-frost)]">
                    <Camera
                      size={24}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className="text-foreground"
                    />
                  </div>
                </div>
              )}

              {/* Subtle Liveliness Scan Ring */}
              {phase !== "idle" && (
                <motion.div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-1 rounded-full border-2 border-primary/70"
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { opacity: [0.4, 1, 0.4] }
                  }
                  transition={{
                    duration: 1.4,
                    repeat: Infinity,
                    ease: EASE_OUT,
                  }}
                />
              )}
            </div>

            <div role="status" aria-live="polite" className="min-h-[20px]">
              {phase === "checking" && (
                <p className="inline-flex items-center gap-2 text-[13px] font-medium text-foreground">
                  <Spinner aria-hidden="true" />
                  <span>Getting your location…</span>
                </p>
              )}
              {phase === "ready" && (
                <p className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
                  <Eye size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Look at the camera and hold still</span>
                </p>
              )}
            </div>

            {phase === "idle" ? (
              <Button
                type="button"
                data-step-error-focus={showPhotoErr ? "true" : undefined}
                aria-describedby={showPhotoErr ? "photo-step-error" : undefined}
                onClick={handleOpenCamera}
              >
                <Camera data-icon="inline-start" size={18} aria-hidden="true" />
                <span>Open camera</span>
              </Button>
            ) : (
              <div className="flex w-full flex-col gap-2">
                <Button
                  type="button"
                  disabled={phase === "checking"}
                  onClick={handleTakePhoto}
                >
                  <CheckCircle2
                    data-icon="inline-start"
                    size={18}
                    aria-hidden="true"
                  />
                  <span>Take photo</span>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="ghost"
                  onClick={stopCapture}
                >
                  Cancel
                </Button>
              </div>
            )}

            {captureError && (
              <p role="alert" className="text-[13px] font-medium text-destructive">
                {captureError}
              </p>
            )}

            {showPhotoErr && !captureError && phase === "idle" && (
              <p
                id="photo-step-error"
                role="alert"
                className="text-[13px] font-medium text-destructive"
              >
                {errors.photo}
              </p>
            )}
          </div>
        )}
      </Card>
      )}
    </div>
  )
}
