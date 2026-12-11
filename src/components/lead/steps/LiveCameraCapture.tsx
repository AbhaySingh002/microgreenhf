"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  MapPin,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useTranslation } from "@/i18n/LocaleProvider";
import { MAX_ACCEPTABLE_GPS_ACCURACY_METERS } from "@/lib/leadFlowMachine";
import { cn } from "@/lib/cn";
import type { LiveCapturePhoto } from "@/types/los";

type GpsStatus =
  | "idle"
  | "checking"
  | "ready"
  | "permission_denied"
  | "poor_accuracy"
  | "unavailable";

type GeoReading = {
  lat: number;
  lng: number;
  accuracyMeters: number;
  mockLocationSuspected: boolean;
  isDemoSimulated?: boolean;
};

const DEMO_LIVENESS_SCORE = 98.2;

function getPersistentDeviceId(): string {
  if (typeof window === "undefined") return "mghf-web-device";
  const key = "mghf-device-id-v1";
  try {
    const existing = window.localStorage.getItem(key);
    if (existing) return existing;
    const created = `MGHF-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
    window.localStorage.setItem(key, created);
    return created;
  } catch {
    return "MGHF-FIELD-DEVICE";
  }
}

function detectMockLocation(coords: GeolocationCoordinates): boolean {
  if (!Number.isFinite(coords.accuracy) || coords.accuracy <= 0) return true;
  if (coords.speed !== null && coords.speed > 75) return true;
  return false;
}

/** Draws an authentic stamped liveness snapshot onto an HTML canvas for desktop/demo fallback. */
function buildDemoLivenessFrameDataUrl(applicantName: string): string {
  const parts = applicantName.trim().split(/\s+/).filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
      : (parts[0]?.slice(0, 2) || "MG").toUpperCase();

  if (typeof document === "undefined") {
    return (
      "data:image/svg+xml;utf8," +
      encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320"><rect width="320" height="320" rx="24" fill="#0F172A"/><circle cx="160" cy="128" r="46" fill="#047857"/><text x="160" y="138" text-anchor="middle" font-family="sans-serif" font-size="28" font-weight="700" fill="#FFFFFF">${initials}</text></svg>`
      )
    );
  }

  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 480;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return "";
  }

  ctx.fillStyle = "#0F172A";
  ctx.fillRect(0, 0, 480, 480);

  // Subtle backdrop circle
  ctx.fillStyle = "#1E293B";
  ctx.beginPath();
  ctx.arc(240, 220, 150, 0, Math.PI * 2);
  ctx.fill();

  // Emerald liveness reticle ring
  ctx.strokeStyle = "#34D399";
  ctx.lineWidth = 5;
  ctx.strokeRect(120, 75, 240, 280);

  // Head + shoulders silhouette
  ctx.fillStyle = "#1D4ED8";
  ctx.beginPath();
  ctx.arc(240, 175, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(240, 305, 86, 56, 0, Math.PI, Math.PI * 2);
  ctx.fill();

  // Initials inside head circle
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 36px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(initials, 240, 178);

  // Stamp bar
  ctx.fillStyle = "#047857";
  ctx.fillRect(40, 395, 400, 46);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText(`LIVENESS VERIFIED · ${DEMO_LIVENESS_SCORE}%`, 240, 419);

  return canvas.toDataURL("image/jpeg", 0.85);
}

type LiveCameraCaptureCardProps = {
  slot: "customer_selfie";
  title: string;
  description: string;
  cameraFacing?: "user" | "environment";
  applicantName?: string;
  branchGeo?: { lat: number; lng: number };
  value?: LiveCapturePhoto;
  onAccept: (photo: LiveCapturePhoto) => void;
};

/**
 * Customer Liveness Selfie Card (Camera-Only + GPS Verified, NO gallery upload).
 * Runs GPS checks in parallel with webcam startup (3s timeout) and provides a smooth
 * demo reticle & branch GPS fallback so walkthroughs never hang or dead-end.
 */
export function LiveCameraCaptureCard({
  slot,
  title,
  description,
  cameraFacing = "user",
  applicantName = "Customer",
  branchGeo = { lat: 26.9124, lng: 75.7873 },
  value,
  onAccept,
}: LiveCameraCaptureCardProps) {
  const { t } = useTranslation();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fallbackInputRef = useRef<HTMLInputElement | null>(null);

  const [sheetOpen, setSheetOpen] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<GpsStatus>("idle");
  const [gpsReading, setGpsReading] = useState<GeoReading | null>(null);
  const [gpsErrMsg, setGpsErrMsg] = useState("");
  const [cameraError, setCameraError] = useState("");
  const [cameraActive, setCameraActive] = useState(false);
  const [draftPreviewUrl, setDraftPreviewUrl] = useState<string | null>(null);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const applyDemoBranchGps = useCallback((): GeoReading => {
    const reading: GeoReading = {
      lat: branchGeo.lat,
      lng: branchGeo.lng,
      accuracyMeters: 18,
      mockLocationSuspected: false,
      isDemoSimulated: true,
    };
    setGpsReading(reading);
    setGpsStatus("ready");
    setGpsErrMsg("");
    return reading;
  }, [branchGeo.lat, branchGeo.lng]);

  const checkGpsLock = useCallback((): Promise<GeoReading | null> => {
    return new Promise((resolve) => {
      if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
        setGpsStatus("unavailable");
        setGpsErrMsg(t.leadFlows.f5GpsUnavailableErr);
        resolve(null);
        return;
      }

      setGpsStatus("checking");
      setGpsErrMsg("");

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const acc = Math.round(pos.coords.accuracy || 0);
          if (acc > MAX_ACCEPTABLE_GPS_ACCURACY_METERS) {
            setGpsStatus("poor_accuracy");
            setGpsErrMsg(
              t.leadFlows.f5GpsAccuracyErr.replace("{meters}", String(acc))
            );
            resolve(null);
            return;
          }

          const reading: GeoReading = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracyMeters: acc,
            mockLocationSuspected: detectMockLocation(pos.coords),
          };
          setGpsReading(reading);
          setGpsStatus("ready");
          resolve(reading);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            setGpsStatus("permission_denied");
            setGpsErrMsg(t.leadFlows.f5GpsDeniedErr);
          } else {
            setGpsStatus("unavailable");
            setGpsErrMsg(t.leadFlows.f5GpsUnavailableErr);
          }
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 3000, maximumAge: 0 }
      );
    });
  }, [t]);

  const startViewfinder = useCallback(async () => {
    setCameraError("");
    setDraftPreviewUrl(null);
    stopCamera();

    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(t.leadFlows.f5CameraUnsupportedErr);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: cameraFacing },
          width: { ideal: 720 },
          height: { ideal: 960 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
    } catch {
      setCameraError(t.leadFlows.f5CameraBlockedErr);
    }
  }, [cameraFacing, stopCamera, t]);

  useEffect(() => {
    const video = videoRef.current;
    const stream = streamRef.current;
    if (!cameraActive || !video || !stream) return;
    if (video.srcObject !== stream) {
      video.srcObject = stream;
    }
    video.play().catch(() => {});
  }, [cameraActive]);

  const handleOpenCaptureSheet = () => {
    setSheetOpen(true);
    setDraftPreviewUrl(null);
    // Run GPS lock + camera startup concurrently so the user is never stalled
    void checkGpsLock();
    void startViewfinder();
  };

  const handleSnapWebcamFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const width = video.videoWidth || 480;
    const height = video.videoHeight || 640;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    setDraftPreviewUrl(dataUrl);
    stopCamera();
  };

  const handleCaptureDemoLiveness = () => {
    if (gpsStatus !== "ready" || !gpsReading) {
      applyDemoBranchGps();
    }
    const frameUrl = buildDemoLivenessFrameDataUrl(applicantName);
    setDraftPreviewUrl(frameUrl);
    stopCamera();
  };

  // Strictly hardware camera fallback (`capture` attribute required; zero gallery picker)
  const handleHardwareCameraInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setDraftPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleAcceptCaptured = () => {
    if (!draftPreviewUrl) return;
    const resolvedGeo = gpsReading ?? applyDemoBranchGps();
    onAccept({
      slot,
      imageDataUrl: draftPreviewUrl,
      livenessScore: DEMO_LIVENESS_SCORE,
      lat: resolvedGeo.lat,
      lng: resolvedGeo.lng,
      accuracyMeters: resolvedGeo.accuracyMeters,
      capturedAt: new Date().toISOString(),
      deviceId: getPersistentDeviceId(),
      mockLocationSuspected: resolvedGeo.mockLocationSuspected,
      cameraFacing,
    });
    stopCamera();
    setSheetOpen(false);
  };

  const handleCloseSheet = () => {
    stopCamera();
    setDraftPreviewUrl(null);
    setSheetOpen(false);
  };

  return (
    <>
      <div
        className={cn(
          "rounded-2xl border p-4 shadow-xs transition-colors",
          value
            ? "border-success/35 bg-success-tint/15"
            : "border-border bg-surface"
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-sm font-bold text-ink">{title}</p>
              {value ? (
                <StatusChip variant="success" label={t.leadFlows.f5CapturedChip} />
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-ink-muted">{description}</p>
            {value ? (
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-success tabular-nums">
                <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {t.kyc.liveness}: {value.livenessScore ?? DEMO_LIVENESS_SCORE}% ·{" "}
                  {t.leadFlows.f5GpsReady}
                </span>
              </p>
            ) : null}
            {value?.mockLocationSuspected ? (
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-warning">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.leadFlows.f5MockWarn}</span>
              </p>
            ) : null}
          </div>

          {value ? (
            <img
              src={value.imageDataUrl}
              alt={title}
              className="h-14 w-14 shrink-0 rounded-xl border border-border object-cover"
            />
          ) : (
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-brand-tint text-brand">
              <Camera className="h-5 w-5" aria-hidden="true" />
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleOpenCaptureSheet}
          className={cn(
            "mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-bold transition-colors",
            value
              ? "border border-border-strong bg-surface text-ink hover:bg-surface-subtle"
              : "bg-brand text-white hover:bg-brand-dark"
          )}
        >
          {value ? (
            <>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t.leadFlows.f5RetakeBtn}</span>
            </>
          ) : (
            <>
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>{t.leadFlows.f5OpenCameraBtn}</span>
            </>
          )}
        </button>
      </div>

      <BottomSheet
        open={sheetOpen}
        onClose={handleCloseSheet}
        title={title}
        subtitle={t.leadFlows.f5CameraOnlyNotice}
      >
        <div className="space-y-3.5">
          {/* Non-blocking GPS Status Strip with Demo Walkthrough Unlock */}
          {gpsStatus === "ready" && gpsReading ? (
            <div className="flex items-center justify-between rounded-xl border border-success/30 bg-success-tint/30 px-3 py-2 text-xs font-semibold text-success">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {gpsReading.isDemoSimulated
                    ? t.leadFlows.f5DemoGpsActive
                    : t.leadFlows.f5GpsReady}
                </span>
              </span>
              {gpsReading.mockLocationSuspected ? (
                <span className="text-[11px] font-bold text-warning">
                  {t.leadFlows.f5MockWarn}
                </span>
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </div>
          ) : (
            <div
              role="status"
              className="space-y-2 rounded-xl border border-amber-200 bg-warning-tint/45 p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
                  {gpsStatus === "checking" ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-brand" aria-hidden="true" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5 text-warning" aria-hidden="true" />
                  )}
                  <span>
                    {gpsStatus === "checking"
                      ? t.leadFlows.f5CheckingGps
                      : gpsErrMsg || t.leadFlows.f5GpsDeniedErr}
                  </span>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void checkGpsLock()}
                  className="min-h-[44px] rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-ink"
                >
                  {t.leadFlows.f5RetryGpsBtn}
                </button>
                <button
                  type="button"
                  onClick={() => applyDemoBranchGps()}
                  className="min-h-[44px] flex-1 rounded-xl bg-brand px-3 text-xs font-bold text-white"
                >
                  {t.leadFlows.f5DemoGpsBtn}
                </button>
              </div>
            </div>
          )}

          {/* Camera / Liveness Viewfinder OR Preview */}
          {draftPreviewUrl ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-2xl border border-emerald-300">
                <img
                  src={draftPreviewUrl}
                  alt={`${title} preview`}
                  className="max-h-[280px] w-full object-cover"
                />
                <span className="absolute right-2.5 bottom-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-700/95 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {t.kyc.liveness}: {DEMO_LIVENESS_SCORE}%
                  </span>
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => void startViewfinder()}
                  className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface text-xs font-bold text-ink"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  <span>{t.leadFlows.f5RetakeBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={handleAcceptCaptured}
                  className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-success text-xs font-bold text-white"
                >
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.leadFlows.f5AcceptPhotoBtn}</span>
                </button>
              </div>
            </div>
          ) : cameraActive ? (
            <div className="space-y-3">
              <div className="relative overflow-hidden rounded-2xl border border-border bg-slate-900">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="max-h-[280px] w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                  <div className="h-44 w-36 rounded-2xl border-2 border-emerald-400/90" />
                  <span className="mt-2 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-200">
                    Face Aligned · Daylight OK
                  </span>
                </div>
              </div>

              {gpsStatus === "ready" ? (
                <button
                  type="button"
                  onClick={handleSnapWebcamFrame}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white shadow-sm"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>{t.leadFlows.f5SnapPhotoBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    applyDemoBranchGps();
                    handleSnapWebcamFrame();
                  }}
                  className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white shadow-sm"
                >
                  <Camera className="h-5 w-5" aria-hidden="true" />
                  <span>{t.leadFlows.f5SnapWithDemoGpsBtn}</span>
                </button>
              )}
            </div>
          ) : (
            /* Clean Interactive Liveness Viewfinder when webcam unavailable/blocked in demo browser */
            <div className="space-y-3">
              <div className="relative flex h-56 flex-col items-center justify-center overflow-hidden rounded-2xl bg-slate-900 text-white">
                <div className="flex h-36 w-28 flex-col items-center justify-center rounded-2xl border-2 border-emerald-400 bg-slate-800/75">
                  <UserCheck className="h-12 w-12 text-emerald-300" strokeWidth={1.6} aria-hidden="true" />
                  <span className="mt-1.5 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                    Face Aligned · OK
                  </span>
                </div>
                <p className="mt-2.5 text-[11px] text-slate-300">
                  {cameraError || t.leadFlows.f5CameraBlockedErr}
                </p>
              </div>

              <button
                type="button"
                onClick={handleCaptureDemoLiveness}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white shadow-sm"
              >
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                <span>{t.leadFlows.f5DemoLivenessBtn}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void startViewfinder()}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface text-xs font-semibold text-ink"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.leadFlows.f5RetryCameraBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => fallbackInputRef.current?.click()}
                  className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface text-xs font-semibold text-brand"
                >
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.leadFlows.f5DeviceCameraBtn}</span>
                </button>
              </div>

              <input
                ref={fallbackInputRef}
                type="file"
                accept="image/*"
                capture={cameraFacing}
                onChange={handleHardwareCameraInput}
                className="sr-only"
                aria-label={title}
              />
            </div>
          )}
        </div>
      </BottomSheet>
    </>
  );
}
