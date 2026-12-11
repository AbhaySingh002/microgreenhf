"use client";

import { useState } from "react";
import { Calculator, ShieldCheck, Store } from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { useTranslation } from "@/i18n/LocaleProvider";
import { calculateEmi, formatInr, getRbiMaxLtvPct } from "@/lib/formatters";

export function EmiEligibilityToolView() {
  const { t } = useTranslation();

  const [loanAmount, setLoanAmount] = useState(1_250_000);
  const [roi, setRoi] = useState(12.25);
  const [tenureYears, setTenureYears] = useState(15);

  const [assessedIncome, setAssessedIncome] = useState(38_000);
  const [existingEmis, setExistingEmis] = useState(3_200);
  const [propertyValue, setPropertyValue] = useState(1_750_000);

  const months = tenureYears * 12;
  const emi = calculateEmi(loanAmount, roi, months);
  const totalPayable = emi * months;
  const totalInterest = Math.max(0, totalPayable - loanAmount);

  // Max EMI at 50% FOIR
  const maxEmiFoir = Math.max(0, Math.round(assessedIncome * 0.5 - existingEmis));
  // Back-solve approximate loan from max EMI
  const monthlyRate = roi / 12 / 100;
  const pow = Math.pow(1 + monthlyRate, months);
  const maxLoanByIncome =
    monthlyRate > 0 ? Math.round((maxEmiFoir * (pow - 1)) / (monthlyRate * pow)) : 0;

  const rbiCapPct = getRbiMaxLtvPct(loanAmount);
  const maxLoanByLtv = Math.round((propertyValue * rbiCapPct) / 100);
  const recommendedMax = Math.min(maxLoanByIncome, maxLoanByLtv);

  return (
    <div className="flex min-h-full flex-col bg-canvas">
      <AppHeader backHref="/" title={t.emiTool.title} subtitle={t.emiTool.subtitle} />

      <div className="flex-1 space-y-4 px-3.5 pt-3.5 pb-10">
        {/* Standard EMI Calculator */}
        <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
            <Calculator className="h-4 w-4" />
            <span>{t.emiTool.title}</span>
          </div>

          <div>
            <div className="mb-1 flex justify-between text-xs font-semibold">
              <span className="text-ink">{t.emiTool.loanAmount}</span>
              <span className="text-brand tabular-nums">{formatInr(loanAmount)}</span>
            </div>
            <input
              type="range"
              min={100_000}
              max={5_000_000}
              step={50_000}
              value={loanAmount}
              onChange={(e) => setLoanAmount(Number(e.target.value))}
              className="w-full accent-brand"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {t.emiTool.interestRate}
              </label>
              <input
                type="number"
                step={0.25}
                value={roi}
                onChange={(e) => setRoi(Number(e.target.value) || 0)}
                className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm font-semibold text-ink tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {t.emiTool.tenureYears}
              </label>
              <input
                type="number"
                min={1}
                max={25}
                value={tenureYears}
                onChange={(e) => setTenureYears(Number(e.target.value) || 1)}
                className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm font-semibold text-ink tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 rounded-xl bg-brand-tint/70 p-3 text-center">
            <div>
              <span className="block text-[10px] font-medium text-ink-muted">
                {t.emiTool.monthlyEmi}
              </span>
              <span className="mt-0.5 block text-sm font-bold text-brand tabular-nums">
                {formatInr(emi)}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-medium text-ink-muted">
                {t.emiTool.totalInterest}
              </span>
              <span className="mt-0.5 block text-xs font-bold text-ink tabular-nums">
                {formatInr(totalInterest)}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-medium text-ink-muted">
                {t.emiTool.totalPayable}
              </span>
              <span className="mt-0.5 block text-xs font-bold text-ink tabular-nums">
                {formatInr(totalPayable)}
              </span>
            </div>
          </div>
        </section>

        {/* Shopkeeper FOIR + RBI LTV Eligibility */}
        <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-success">
            <Store className="h-4 w-4" />
            <span>{t.emiTool.shopkeeperTitle}</span>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {t.emiTool.assessedIncome}
              </label>
              <input
                type="number"
                value={assessedIncome}
                onChange={(e) => setAssessedIncome(Number(e.target.value) || 0)}
                className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink tabular-nums"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                {t.emiTool.existingEmis}
              </label>
              <input
                type="number"
                value={existingEmis}
                onChange={(e) => setExistingEmis(Number(e.target.value) || 0)}
                className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.emiTool.propertyValue}
            </label>
            <input
              type="number"
              value={propertyValue}
              onChange={(e) => setPropertyValue(Number(e.target.value) || 0)}
              className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink tabular-nums"
            />
          </div>

          <div className="space-y-2 rounded-xl border border-border bg-canvas p-3 text-xs">
            <div className="flex justify-between">
              <span className="text-ink-muted">{t.emiTool.maxEmiFoir}</span>
              <span className="font-bold text-ink tabular-nums">{formatInr(maxEmiFoir)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">{t.emiTool.maxLoanIncome}</span>
              <span className="font-bold text-ink tabular-nums">{formatInr(maxLoanByIncome)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-ink-muted">
                {t.emiTool.maxLoanLtv} ({rbiCapPct}%)
              </span>
              <span className="font-bold text-ink tabular-nums">{formatInr(maxLoanByLtv)}</span>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-success-tint p-3.5">
            <span className="flex items-center gap-1.5 text-xs font-bold text-success">
              <ShieldCheck className="h-4.5 w-4.5" />
              {t.emiTool.finalEligible}
            </span>
            <span className="text-base font-bold text-success tabular-nums">
              {formatInr(recommendedMax)}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
