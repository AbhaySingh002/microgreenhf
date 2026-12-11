"use client";

import { useState } from "react";
import { Camera, CheckCircle2, CreditCard, IdCard, Loader2, ScanLine } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useTranslation } from "@/i18n/LocaleProvider";
import type { OcrPrefillSnapshot } from "@/types/los";

type OcrScanSheetProps = {
  open: boolean;
  onClose: () => void;
  onApply: (snapshot: OcrPrefillSnapshot) => void;
};

/**
 * Simulated mobile Edge OCR scanner capturing PAN / Aadhaar card fields locally
 * before manual typing so field officers review extracted values instead of typing.
 */
export function OcrScanSheet({ open, onClose, onApply }: OcrScanSheetProps) {
  const { t } = useTranslation();
  const [scanningDoc, setScanningDoc] = useState<"pan" | "aadhaar" | null>(null);
  const [preview, setPreview] = useState<OcrPrefillSnapshot | null>(null);

  const handleSimulateCapture = (docType: "pan" | "aadhaar") => {
    setScanningDoc(docType);
    window.setTimeout(() => {
      const nowLabel = new Date().toLocaleTimeString("en-IN", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      });
      if (docType === "pan") {
        setPreview({
          docType: "pan",
          fullName: "Meena Rajesh Sharma",
          firstName: "Meena",
          middleName: "Rajesh",
          lastName: "Sharma",
          panNumber: "MEEPS8421F",
          capturedAt: nowLabel,
        });
      } else {
        setPreview({
          docType: "aadhaar",
          fullName: "Meena Rajesh Sharma",
          firstName: "Meena",
          middleName: "Rajesh",
          lastName: "Sharma",
          aadhaarMasked: "XXXX XXXX 8421",
          address: "Shop 7, Sodala Sabzi Mandi Main Road, Jaipur",
          pincode: "302019",
          capturedAt: nowLabel,
        });
      }
      setScanningDoc(null);
    }, 550);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.leadHub.ocrSheetTitle}
      subtitle={t.leadHub.quickPrefillSub}
    >
      <div className="space-y-3.5">
        {/* Camera Frame Preview */}
        <div className="relative flex min-h-[140px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand/40 bg-slate-900 p-4 text-center text-white">
          {scanningDoc ? (
            <>
              <Loader2 className="h-7 w-7 animate-spin text-blue-300" />
              <p className="mt-2 text-xs font-semibold">Extracting OCR fields locally…</p>
            </>
          ) : preview ? (
            <>
              <CheckCircle2 className="h-7 w-7 text-emerald-400" />
              <p className="mt-2 text-sm font-bold">{preview.fullName}</p>
              <p className="mt-0.5 font-mono text-xs text-slate-300">
                {preview.panNumber ? `PAN: ${preview.panNumber}` : `Aadhaar: ${preview.aadhaarMasked}`}
                {preview.pincode ? ` · Pin ${preview.pincode}` : ""}
              </p>
            </>
          ) : (
            <>
              <ScanLine className="h-7 w-7 text-blue-300" />
              <p className="mt-2 text-xs font-semibold text-slate-100">
                Align PAN card or Aadhaar QR inside camera box
              </p>
              <p className="mt-0.5 text-[11px] text-slate-400">
                Zero cloud image leak · On-device field extraction
              </p>
            </>
          )}
        </div>

        {/* Single-Tap Card Triggers */}
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={Boolean(scanningDoc)}
            onClick={() => handleSimulateCapture("pan")}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle"
          >
            <CreditCard className="h-4 w-4 text-brand" />
            <span>{t.leadHub.ocrCapturePan}</span>
          </button>

          <button
            type="button"
            disabled={Boolean(scanningDoc)}
            onClick={() => handleSimulateCapture("aadhaar")}
            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-ink hover:bg-surface-subtle"
          >
            <IdCard className="h-4 w-4 text-brand" />
            <span>{t.leadHub.ocrCaptureAadhaar}</span>
          </button>
        </div>

        {preview ? (
          <button
            type="button"
            onClick={() => {
              onApply(preview);
              onClose();
            }}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-success px-4 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            <Camera className="h-4.5 w-4.5" />
            <span>{t.leadHub.ocrApplyBtn}</span>
          </button>
        ) : null}
      </div>
    </BottomSheet>
  );
}
