"use client";

import { Building, CheckCircle2, MapPin, Scale, ShieldCheck, Wrench } from "lucide-react";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { formatInr, getRbiMaxLtvPct } from "@/lib/formatters";
import type { Application, CollateralDetails } from "@/types/los";

export function CollateralLegalTechTab({ app }: { app: Application }) {
  const { t } = useTranslation();
  const { updateCollateral } = useLosStore();
  const { collateral } = app;

  const maxAllowedLtv = getRbiMaxLtvPct(app.requestedAmount);
  const actualLtv =
    collateral.estimatedMarketValue > 0
      ? Math.round((app.requestedAmount / collateral.estimatedMarketValue) * 100)
      : 0;
  const withinCap = actualLtv > 0 && actualLtv <= maxAllowedLtv;

  return (
    <div className="space-y-4">
      <h2 className="text-base font-bold text-ink">{t.underwriting.collateralTitle}</h2>

      {/* Property & LTV Valuation Card */}
      <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
          <Building className="h-4 w-4" />
          <span>{t.underwriting.propertyType}</span>
        </div>

        <div className="grid grid-cols-1 gap-2.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.underwriting.propertyType}
            </label>
            <select
              value={collateral.propertyType}
              onChange={(e) =>
                updateCollateral(app.id, (prev) => ({
                  ...prev,
                  propertyType: e.target.value as CollateralDetails["propertyType"],
                }))
              }
              className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface px-3 text-sm text-ink"
            >
              <option value="Self-Construction">Self-Construction</option>
              <option value="Resale Purchase">Resale Purchase</option>
              <option value="Plot + Construction">Plot + Construction</option>
              <option value="Home Extension / Improvement">Home Extension / Improvement</option>
              <option value="Shop-cum-Residence">Shop-cum-Residence</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.underwriting.ownershipDoc}
            </label>
            <select
              value={collateral.ownershipDocType}
              onChange={(e) =>
                updateCollateral(app.id, (prev) => ({
                  ...prev,
                  ownershipDocType: e.target.value as CollateralDetails["ownershipDocType"],
                }))
              }
              className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface px-3 text-sm text-ink"
            >
              <option value="Registered Sale Deed">Registered Sale Deed</option>
              <option value="Patta / Gram Panchayat NOC">Patta / Gram Panchayat NOC</option>
              <option value="Allotment Letter">Allotment Letter</option>
              <option value="Mother Deed Chain">Mother Deed Chain</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.underwriting.marketValue}
            </label>
            <input
              type="number"
              inputMode="numeric"
              value={collateral.estimatedMarketValue}
              onChange={(e) => {
                const mv = Number(e.target.value) || 0;
                updateCollateral(app.id, (prev) => ({
                  ...prev,
                  estimatedMarketValue: mv,
                  distressValue: Math.round(mv * 0.8),
                }));
              }}
              className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm font-semibold text-ink tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.underwriting.roadWidth}
            </label>
            <input
              type="number"
              value={collateral.roadWidthFt}
              onChange={(e) =>
                updateCollateral(app.id, (prev) => ({
                  ...prev,
                  roadWidthFt: Number(e.target.value) || 0,
                }))
              }
              className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink tabular-nums"
            />
          </div>
        </div>

        {/* RBI LTV Guardrail Banner */}
        <div
          className={`rounded-xl border p-3 ${
            withinCap
              ? "border-emerald-200 bg-success-tint/60"
              : "border-red-200 bg-danger-tint/60"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-ink">{t.underwriting.rbiLtvCheck}</span>
            <StatusChip
              variant={withinCap ? "success" : "danger"}
              label={withinCap ? t.underwriting.ltvWithinCap : t.underwriting.ltvBreach}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className="text-ink-muted">
              Loan {formatInr(app.requestedAmount)} / Market {formatInr(collateral.estimatedMarketValue)}
            </span>
            <span className="font-mono font-bold text-ink tabular-nums">
              {actualLtv}% (Cap {maxAllowedLtv}%)
            </span>
          </div>
          <p className="mt-1 text-[10px] text-ink-muted">
            RBI HFC Master Direction: 90% ≤ ₹30L · 80% ₹30–75L · 75% &gt; ₹75L (excl. stamp duty).
          </p>
        </div>
      </section>

      {/* Legal, Technical & CERSAI Tracks */}
      <section className="space-y-2.5 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <div className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/50 p-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Scale className="h-4.5 w-4.5 text-brand" />
            <div>
              <p className="font-semibold text-ink">{t.underwriting.legalStatus}</p>
              <p className="text-[11px] text-ink-muted">{collateral.legalAdvocate}</p>
            </div>
          </div>
          <StatusChip
            variant={collateral.legalStatus === "Cleared" ? "success" : "warning"}
            label={collateral.legalStatus}
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/50 p-3 text-xs">
          <div className="flex items-center gap-2.5">
            <Wrench className="h-4.5 w-4.5 text-brand" />
            <div>
              <p className="font-semibold text-ink">{t.underwriting.technicalStatus}</p>
              <p className="text-[11px] text-ink-muted">{collateral.technicalEngineer}</p>
            </div>
          </div>
          <StatusChip
            variant={collateral.technicalStatus === "Cleared" ? "success" : "warning"}
            label={collateral.technicalStatus}
          />
        </div>

        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-success-tint/50 p-3 text-xs">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-4.5 w-4.5 text-success" />
            <div>
              <p className="font-semibold text-ink">{t.underwriting.cersaiStatus}</p>
              <p className="text-[11px] text-ink-muted">
                <MapPin className="mr-1 inline h-3 w-3" />
                {collateral.geoLat}, {collateral.geoLng}
              </p>
            </div>
          </div>
          <StatusChip variant="success" label={t.underwriting.cersaiClear} />
        </div>

        {collateral.legalStatus !== "Cleared" || collateral.technicalStatus !== "Cleared" ? (
          <button
            type="button"
            onClick={() =>
              updateCollateral(app.id, (prev) => ({
                ...prev,
                legalStatus: "Cleared",
                technicalStatus: "Cleared",
              }))
            }
            className="flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-brand px-4 text-xs font-semibold text-white hover:bg-brand-strong"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>Mark Legal &amp; Technical Cleared (Demo)</span>
          </button>
        ) : null}
      </section>
    </div>
  );
}
