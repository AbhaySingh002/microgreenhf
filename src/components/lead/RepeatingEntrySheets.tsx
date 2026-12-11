"use client";

import { useState } from "react";
import { CheckCircle2, Users } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { IndianCurrencyInput } from "@/components/ui/IndianCurrencyInput";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import { formatUppercasePan } from "@/lib/leadCatalog";
import type { CoApplicant, CoApplicantDraft, ExistingObligationDraft } from "@/types/los";

const CO_RELATIONS: CoApplicant["relation"][] = [
  "Spouse",
  "Mother",
  "Father",
  "Son",
  "Partner",
];

type AddCoApplicantSheetProps = {
  open: boolean;
  onClose: () => void;
  onAdd: (item: CoApplicantDraft) => void;
};

/** Slide-up BottomSheet to add a Co-Applicant / Female Co-Owner without screen bloat. */
export function AddCoApplicantSheet({ open, onClose, onAdd }: AddCoApplicantSheetProps) {
  const { t } = useTranslation();
  const [name, setName] = useState("");
  const [relation, setRelation] = useState<CoApplicant["relation"]>("Spouse");
  const [isFemaleOwner, setIsFemaleOwner] = useState(true);
  const [monthlyIncome, setMonthlyIncome] = useState(12_000);
  const [pan, setPan] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(t.addLead.errName);
      return;
    }
    onAdd({
      id: `co-${Date.now()}`,
      name: name.trim(),
      relation,
      isFemaleOwner,
      monthlyIncome,
      pan: pan.trim() || undefined,
    });
    setName("");
    setPan("");
    setError("");
    onClose();
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.leadHub.addCoAppBtn}
      subtitle={t.appOverview.pmayCoOwnerHint}
    >
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="co-name" className="mb-1 block text-sm font-semibold text-ink">
            {t.kyc.fullName} <span className="text-danger">*</span>
          </label>
          <input
            id="co-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            placeholder="e.g. Sunita Devi Sharma"
            className="min-h-[48px] w-full rounded-xl border border-border-strong bg-surface px-3 text-base text-ink focus:border-brand"
          />
          {error ? <p className="mt-1 text-xs font-medium text-danger">{error}</p> : null}
        </div>

        {/* Single-Tap Relation Selection Cards (<= 5 choices) */}
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-ink">Relation</span>
          <div className="grid grid-cols-3 gap-2">
            {CO_RELATIONS.map((rel) => (
              <button
                key={rel}
                type="button"
                onClick={() => {
                  setRelation(rel);
                  setIsFemaleOwner(rel === "Spouse" || rel === "Mother");
                }}
                className={cn(
                  "min-h-[42px] rounded-xl border text-xs font-semibold transition-colors",
                  relation === rel
                    ? "border-brand bg-brand text-white"
                    : "border-border bg-surface-subtle text-ink hover:border-brand/40"
                )}
              >
                {rel}
              </button>
            ))}
          </div>
        </div>

        <label className="flex min-h-[46px] cursor-pointer items-center gap-2.5 rounded-xl border border-brand/25 bg-brand-tint/30 px-3 py-2">
          <input
            type="checkbox"
            checked={isFemaleOwner}
            onChange={(e) => setIsFemaleOwner(e.target.checked)}
            className="h-4.5 w-4.5 rounded accent-brand"
          />
          <span className="text-xs font-semibold text-ink">{t.appOverview.pmayBadge}</span>
        </label>

        <IndianCurrencyInput
          id="co-income"
          label={t.underwriting.coAppIncome}
          value={monthlyIncome}
          onChange={setMonthlyIncome}
        />

        <div>
          <label htmlFor="co-pan" className="mb-1 block text-xs font-semibold text-ink-muted">
            {t.leadHub.panOptionalLabel}
          </label>
          <input
            id="co-pan"
            type="text"
            value={pan}
            maxLength={10}
            onChange={(e) => setPan(formatUppercasePan(e.target.value))}
            placeholder="ABCDE1234F"
            className="min-h-[46px] w-full rounded-xl border border-border-strong bg-surface px-3 font-mono text-base uppercase text-ink"
          />
        </div>

        <button
          type="submit"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          <Users className="h-4.5 w-4.5" />
          <span>{t.leadHub.addCoAppBtn}</span>
        </button>
      </form>
    </BottomSheet>
  );
}

type AddObligationSheetProps = {
  open: boolean;
  onClose: () => void;
  onAdd: (item: ExistingObligationDraft) => void;
};

/** Slide-up BottomSheet to add repeating Existing EMI / Shop Loan obligations cleanly. */
export function AddObligationSheet({ open, onClose, onAdd }: AddObligationSheetProps) {
  const { t } = useTranslation();
  const [lenderName, setLenderName] = useState("");
  const [monthlyEmi, setMonthlyEmi] = useState(3500);
  const [remainingMonths, setRemainingMonths] = useState(18);
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!lenderName.trim()) {
      setError("Enter lender or Microfinance / Bank name.");
      return;
    }
    onAdd({
      id: `obl-${Date.now()}`,
      lenderName: lenderName.trim(),
      monthlyEmi,
      remainingMonths,
    });
    setLenderName("");
    setError("");
    onClose();
  };

  return (
    <BottomSheet open={open} onClose={onClose} title={t.leadHub.addObligationBtn}>
      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label htmlFor="obl-lender" className="mb-1 block text-sm font-semibold text-ink">
            {t.leadHub.obligationLender} <span className="text-danger">*</span>
          </label>
          <input
            id="obl-lender"
            type="text"
            value={lenderName}
            onChange={(e) => {
              setLenderName(e.target.value);
              setError("");
            }}
            placeholder="e.g. Ujjivan SFB / Bajaj Two-Wheeler"
            className="min-h-[48px] w-full rounded-xl border border-border-strong bg-surface px-3 text-base text-ink focus:border-brand"
          />
          {error ? <p className="mt-1 text-xs font-medium text-danger">{error}</p> : null}
        </div>

        <IndianCurrencyInput
          id="obl-emi"
          label={t.leadHub.obligationEmi}
          value={monthlyEmi}
          onChange={setMonthlyEmi}
          required
        />

        <div>
          <label htmlFor="obl-months" className="mb-1 block text-xs font-semibold text-ink">
            {t.leadHub.obligationMonths}
          </label>
          <input
            id="obl-months"
            type="number"
            inputMode="numeric"
            min={1}
            max={240}
            value={remainingMonths}
            onChange={(e) => setRemainingMonths(Math.max(1, Number(e.target.value) || 1))}
            className="min-h-[46px] w-full rounded-xl border border-border-strong bg-surface px-3 font-mono text-base text-ink tabular-nums"
          />
        </div>

        <button
          type="submit"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          <CheckCircle2 className="h-4.5 w-4.5" />
          <span>{t.leadHub.addObligationBtn}</span>
        </button>
      </form>
    </BottomSheet>
  );
}
