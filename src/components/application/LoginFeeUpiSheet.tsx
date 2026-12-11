"use client";

import { useState } from "react";
import { CheckCircle2, QrCode, ReceiptIndianRupee, Smartphone } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { formatInr } from "@/lib/formatters";
import { cn } from "@/lib/cn";

type LoginFeeUpiSheetProps = {
  open: boolean;
  onClose: () => void;
  appId: string;
  applicantName: string;
  amount: number;
};

/** Dynamic UPI QR + Payment Link + Cash/Cheque collection sheet for Login Fee / IMD. */
export function LoginFeeUpiSheet({
  open,
  onClose,
  appId,
  applicantName,
  amount,
}: LoginFeeUpiSheetProps) {
  const { t } = useTranslation();
  const { collectLoginFee } = useLosStore();
  const [mode, setMode] = useState<"UPI QR" | "Payment Link" | "Cash" | "Cheque">("UPI QR");
  const [processing, setProcessing] = useState(false);

  const handleConfirmPayment = () => {
    setProcessing(true);
    setTimeout(() => {
      collectLoginFee(appId, mode);
      setProcessing(false);
      onClose();
    }, 450);
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.appOverview.loginFeeCardTitle}
      subtitle={`${applicantName} · ${formatInr(amount)}`}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(["UPI QR", "Payment Link", "Cash", "Cheque"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={cn(
                "min-h-[42px] rounded-xl border px-3 text-xs font-semibold transition-colors",
                mode === m
                  ? "border-brand bg-brand-tint text-brand"
                  : "border-border bg-surface text-ink-muted hover:text-ink"
              )}
            >
              {m}
            </button>
          ))}
        </div>

        {mode === "UPI QR" ? (
          <div className="rounded-2xl border border-border bg-surface-subtle/60 p-4 text-center">
            <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-2xl border border-border bg-surface p-3 shadow-xs">
              <QrCode className="h-28 w-28 text-ink" strokeWidth={1.5} />
            </div>
            <p className="mt-2.5 text-xs font-bold text-ink tabular-nums">
              mghf.los@icici · {formatInr(amount)}
            </p>
            <p className="mt-0.5 text-[11px] text-ink-muted">{t.appOverview.scanUpiNote}</p>
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-surface-subtle/60 p-3.5 text-xs">
            {mode === "Payment Link" ? (
              <Smartphone className="h-5 w-5 shrink-0 text-brand" />
            ) : (
              <ReceiptIndianRupee className="h-5 w-5 shrink-0 text-brand" />
            )}
            <p className="text-ink-muted">
              {mode === "Payment Link"
                ? t.appOverview.paymentLinkNote
                : t.appOverview.cashReceiptNote}
            </p>
          </div>
        )}

        <button
          type="button"
          disabled={processing}
          onClick={handleConfirmPayment}
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-success px-4 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60"
        >
          <CheckCircle2 className="h-4.5 w-4.5" />
          <span>
            {processing
              ? t.common.loading
              : `${t.appOverview.confirmPaidBtn} (${formatInr(amount)})`}
          </span>
        </button>
      </div>
    </BottomSheet>
  );
}
