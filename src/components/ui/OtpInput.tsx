"use client";

import { useRef } from "react";
import { cn } from "@/lib/cn";

type OtpInputProps = {
  value: string;
  onChange: (next: string) => void;
  onComplete?: (code: string) => void;
  length?: number;
  hasError?: boolean;
  errorId?: string;
  firstInputRef?: React.Ref<HTMLInputElement>;
};

/** 6-digit OTP boxes with auto-advance, auto-submit on completion, backspace handling, paste, and ARIA error linkage. */
export function OtpInput({
  value,
  onChange,
  onComplete,
  length = 6,
  hasError = false,
  errorId,
  firstInputRef,
}: OtpInputProps) {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] ?? "");

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (cleaned.length > 1) {
      const sliced = cleaned.slice(0, length);
      onChange(sliced);
      const nextFocus = Math.min(sliced.length, length - 1);
      inputsRef.current[nextFocus]?.focus();
      if (sliced.length === length && onComplete) {
        onComplete(sliced);
      }
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = cleaned;
    const joined = nextDigits.join("");
    onChange(joined);
    if (cleaned && index < length - 1) {
      inputsRef.current[index + 1]?.focus();
    } else if (cleaned && joined.length === length && onComplete) {
      onComplete(joined);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  return (
    <div className="grid grid-cols-6 gap-2">
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
            if (idx === 0 && typeof firstInputRef === "function") {
              firstInputRef(el);
            } else if (idx === 0 && firstInputRef && "current" in firstInputRef) {
              (firstInputRef as React.MutableRefObject<HTMLInputElement | null>).current = el;
            }
          }}
          type="text"
          inputMode="numeric"
          autoComplete={idx === 0 ? "one-time-code" : "off"}
          maxLength={length}
          aria-label={`OTP digit ${idx + 1} of ${length}`}
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          value={digit}
          onChange={(e) => handleDigitChange(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          className={cn(
            "h-12 w-full rounded-xl border bg-surface text-center font-mono text-lg font-bold text-ink tabular-nums transition-colors",
            hasError
              ? "border-danger bg-danger-tint/25"
              : digit
                ? "border-brand bg-brand-tint/35"
                : "border-border-strong"
          )}
        />
      ))}
    </div>
  );
}
