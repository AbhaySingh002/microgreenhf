"use client";

import { useEffect, useRef, useState } from "react";
import { Info, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

type InfoPopoverButtonProps = {
  label: string;
  content: string;
};

/**
 * Compact `(i)` accessible micro-popover next to regulatory/domain fields,
 * keeping mobile screens crisp while explaining rules on tap.
 */
export function InfoPopoverButton({ label, content }: InfoPopoverButtonProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    window.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      window.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative inline-flex items-center">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-brand transition-colors hover:bg-brand-tint/60 active:scale-95"
      >
        <Info className="h-4 w-4" />
      </button>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.97 }}
            transition={{ duration: 0.14 }}
            role="dialog"
            aria-label={label}
            className="absolute top-9 right-0 z-40 w-64 rounded-2xl border border-brand/25 bg-surface p-3 text-left shadow-lg"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-[11px] font-bold text-brand">{label}</span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close helper"
                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-ink-muted">{content}</p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
