"use client";

import { Camera, CheckCircle2, MapPin, ShieldCheck, Store, Wallet } from "lucide-react";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { calculateEmi, computeShopAssessedIncome, formatInr } from "@/lib/formatters";
import { cn } from "@/lib/cn";
import type { Application, FiPhotoSlot, TradeCategory } from "@/types/los";

const TRADE_CATEGORIES: TradeCategory[] = [
  "Kirana / General Store",
  "Tailor / Boutique",
  "Salon / Parlour",
  "Tea / Food Stall",
  "Hardware / Electrical",
  "Chemist / Medical",
  "Mobile / Repair Shop",
  "Vegetable / Dairy",
];

export function ShopCashFlowPdTab({ app }: { app: Application }) {
  const { t } = useTranslation();
  const { updateShopCashFlow, updateApplication } = useLosStore();
  const { shopCashFlow, householdFoir } = app;

  const { monthlyTurnover, assessedNetIncome } = computeShopAssessedIncome(shopCashFlow);
  const coAppIncome = app.coApplicants.reduce((sum, c) => sum + c.monthlyIncome, 0);
  const totalHouseholdIncome = assessedNetIncome + coAppIncome;
  const proposedEmi = calculateEmi(app.requestedAmount, app.kfs.roiPct, app.tenureMonths);
  const totalObligations = householdFoir.existingEmisMonthly + proposedEmi;
  const foirPct =
    totalHouseholdIncome > 0
      ? Math.round((totalObligations / totalHouseholdIncome) * 100)
      : 100;
  const netSurplus =
    totalHouseholdIncome - householdFoir.livingExpensesMonthly - totalObligations;
  const foirSafe = foirPct <= householdFoir.maxAllowedFoirPct;

  const fiLabels: Record<FiPhotoSlot["id"], string> = {
    shop_exterior: t.underwriting.fiShopExterior,
    shop_stock: t.underwriting.fiShopStock,
    residence: t.underwriting.fiResidence,
    property_site: t.underwriting.fiPropertySite,
  };

  const handleCaptureFi = (slotId: FiPhotoSlot["id"]) => {
    updateShopCashFlow(app.id, (prev) => ({
      ...prev,
      fiPhotos: prev.fiPhotos.map((p) =>
        p.id === slotId
          ? {
              ...p,
              captured: true,
              geoTag: "26.892° N, 75.771° E",
              capturedAt: "Just now",
            }
          : p
      ),
    }));
  };

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-bold text-ink">{t.underwriting.shopPdTitle}</h2>
        <p className="text-xs text-ink-muted">{t.underwriting.shopPdSubtitle}</p>
      </div>

      {/* Shop Profile & Turnover */}
      <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-brand">
          <Store className="h-4 w-4" />
          <span>{t.underwriting.shopName}</span>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-ink">
            {t.underwriting.shopName}
          </label>
          <input
            type="text"
            value={shopCashFlow.shopName}
            onChange={(e) =>
              updateShopCashFlow(app.id, (prev) => ({ ...prev, shopName: e.target.value }))
            }
            className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.underwriting.tradeCategory}
            </label>
            <select
              value={shopCashFlow.tradeCategory}
              onChange={(e) =>
                updateShopCashFlow(app.id, (prev) => ({
                  ...prev,
                  tradeCategory: e.target.value as TradeCategory,
                }))
              }
              className="min-h-[44px] w-full rounded-xl border border-border-strong bg-surface px-2 text-xs text-ink"
            >
              {TRADE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.underwriting.shopOwnership}
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              {(["Owned", "Rented"] as const).map((own) => (
                <button
                  key={own}
                  type="button"
                  onClick={() =>
                    updateShopCashFlow(app.id, (prev) => ({ ...prev, shopOwnership: own }))
                  }
                  className={cn(
                    "min-h-[44px] rounded-xl border text-xs font-semibold",
                    shopCashFlow.shopOwnership === own
                      ? "border-brand bg-brand text-white"
                      : "border-border bg-surface-subtle text-ink-muted"
                  )}
                >
                  {own === "Owned" ? t.underwriting.owned : t.underwriting.rented}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.underwriting.dailyCashSales}
            </label>
            <input
              type="number"
              inputMode="numeric"
              value={shopCashFlow.dailyCashSales}
              onChange={(e) =>
                updateShopCashFlow(app.id, (prev) => ({
                  ...prev,
                  dailyCashSales: Number(e.target.value) || 0,
                }))
              }
              className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm font-semibold text-ink tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.underwriting.dailyUpiSales}
            </label>
            <input
              type="number"
              inputMode="numeric"
              value={shopCashFlow.dailyUpiSales}
              onChange={(e) =>
                updateShopCashFlow(app.id, (prev) => ({
                  ...prev,
                  dailyUpiSales: Number(e.target.value) || 0,
                }))
              }
              className="min-h-[44px] w-full rounded-xl border border-border-strong px-3 text-sm font-semibold text-ink tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              {t.underwriting.vintageYears}
            </label>
            <input
              type="number"
              value={shopCashFlow.vintageYears}
              onChange={(e) =>
                updateShopCashFlow(app.id, (prev) => ({
                  ...prev,
                  vintageYears: Number(e.target.value) || 0,
                }))
              }
              className="min-h-[42px] w-full rounded-xl border border-border-strong px-2.5 text-sm text-ink tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              {t.underwriting.operatingDays}
            </label>
            <input
              type="number"
              max={31}
              value={shopCashFlow.operatingDaysPerMonth}
              onChange={(e) =>
                updateShopCashFlow(app.id, (prev) => ({
                  ...prev,
                  operatingDaysPerMonth: Number(e.target.value) || 0,
                }))
              }
              className="min-h-[42px] w-full rounded-xl border border-border-strong px-2.5 text-sm text-ink tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-[11px] font-semibold text-ink">
              {t.underwriting.tradeMargin}
            </label>
            <input
              type="number"
              max={60}
              value={shopCashFlow.tradeMarginPct}
              onChange={(e) =>
                updateShopCashFlow(app.id, (prev) => ({
                  ...prev,
                  tradeMarginPct: Number(e.target.value) || 0,
                }))
              }
              className="min-h-[42px] w-full rounded-xl border border-border-strong px-2.5 text-sm text-ink tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.underwriting.stockValue}
            </label>
            <input
              type="number"
              value={shopCashFlow.estimatedStockValue}
              onChange={(e) =>
                updateShopCashFlow(app.id, (prev) => ({
                  ...prev,
                  estimatedStockValue: Number(e.target.value) || 0,
                }))
              }
              className="min-h-[42px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink">
              {t.underwriting.wholesalerRef}
            </label>
            <input
              type="text"
              value={shopCashFlow.wholesalerName}
              onChange={(e) =>
                updateShopCashFlow(app.id, (prev) => ({
                  ...prev,
                  wholesalerName: e.target.value,
                }))
              }
              className="min-h-[42px] w-full rounded-xl border border-border-strong px-3 text-xs text-ink"
            />
          </div>
        </div>

        <label className="flex min-h-[42px] cursor-pointer items-center gap-2.5 rounded-xl border border-border bg-surface-subtle/60 px-3 text-xs font-medium text-ink">
          <input
            type="checkbox"
            checked={shopCashFlow.khataVerified}
            onChange={(e) =>
              updateShopCashFlow(app.id, (prev) => ({
                ...prev,
                khataVerified: e.target.checked,
              }))
            }
            className="h-4.5 w-4.5 accent-brand"
          />
          <span>{t.underwriting.khataVerified}</span>
        </label>

        {/* Computed Income Summary */}
        <div className="grid grid-cols-2 gap-2.5 rounded-xl bg-brand-tint/70 p-3">
          <div>
            <span className="block text-[11px] font-medium text-ink-muted">
              {t.underwriting.monthlyTurnover}
            </span>
            <span className="mt-0.5 block text-sm font-bold text-ink tabular-nums">
              {formatInr(monthlyTurnover)}
            </span>
          </div>
          <div>
            <span className="block text-[11px] font-medium text-brand">
              {t.underwriting.assessedNetIncome}
            </span>
            <span className="mt-0.5 block text-base font-bold text-brand tabular-nums">
              {formatInr(assessedNetIncome)}
            </span>
          </div>
        </div>
      </section>

      {/* Household Surplus & FOIR Engine */}
      <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
            <Wallet className="h-4 w-4 text-brand" />
            <span>{t.underwriting.householdFoirTitle}</span>
          </h3>
          <StatusChip
            variant={foirSafe ? "success" : "danger"}
            label={foirSafe ? t.underwriting.foirSafe : t.underwriting.foirHigh}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              {t.underwriting.livingExpenses}
            </label>
            <input
              type="number"
              value={householdFoir.livingExpensesMonthly}
              onChange={(e) =>
                updateApplication(app.id, (prev) => ({
                  ...prev,
                  householdFoir: {
                    ...prev.householdFoir,
                    livingExpensesMonthly: Number(e.target.value) || 0,
                  },
                }))
              }
              className="min-h-[42px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink tabular-nums"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-ink-muted">
              {t.underwriting.existingEmis}
            </label>
            <input
              type="number"
              value={householdFoir.existingEmisMonthly}
              onChange={(e) =>
                updateApplication(app.id, (prev) => ({
                  ...prev,
                  householdFoir: {
                    ...prev.householdFoir,
                    existingEmisMonthly: Number(e.target.value) || 0,
                  },
                }))
              }
              className="min-h-[42px] w-full rounded-xl border border-border-strong px-3 text-sm text-ink tabular-nums"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-canvas p-3 text-center text-xs">
          <div>
            <span className="block text-[10px] text-ink-subtle">{t.underwriting.coAppIncome}</span>
            <span className="mt-0.5 block font-bold text-ink tabular-nums">
              {formatInr(coAppIncome)}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-ink-subtle">{t.underwriting.proposedEmi}</span>
            <span className="mt-0.5 block font-bold text-brand tabular-nums">
              {formatInr(proposedEmi)}
            </span>
          </div>
          <div>
            <span className="block text-[10px] text-ink-subtle">{t.underwriting.foirRatio}</span>
            <span
              className={cn(
                "mt-0.5 block font-bold tabular-nums",
                foirSafe ? "text-success" : "text-danger"
              )}
            >
              {foirPct}%
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-surface-subtle px-3 py-2 text-xs">
          <span className="font-medium text-ink-muted">{t.underwriting.netSurplus}</span>
          <span
            className={cn(
              "font-bold tabular-nums",
              netSurplus >= 0 ? "text-success" : "text-danger"
            )}
          >
            {formatInr(netSurplus)} / mo
          </span>
        </div>
      </section>

      {/* 4 Geo-Tagged Field Investigation Photos */}
      <section className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-sm font-bold text-ink">
            <ShieldCheck className="h-4 w-4 text-brand" />
            <span>{t.underwriting.fiPhotosTitle}</span>
          </h3>
          <span className="font-mono text-xs font-bold text-brand tabular-nums">
            {shopCashFlow.fiPhotos.filter((p) => p.captured).length} / 4
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {shopCashFlow.fiPhotos.map((slot) => (
            <button
              key={slot.id}
              type="button"
              onClick={() => handleCaptureFi(slot.id)}
              className={cn(
                "flex min-h-[86px] flex-col items-start justify-between rounded-xl border p-3 text-left transition-colors",
                slot.captured
                  ? "border-emerald-200 bg-success-tint/50"
                  : "border-dashed border-border-strong bg-surface-subtle/50 hover:border-brand"
              )}
            >
              <div className="flex w-full items-center justify-between">
                {slot.captured ? (
                  <CheckCircle2 className="h-4.5 w-4.5 text-success" />
                ) : (
                  <Camera className="h-4.5 w-4.5 text-brand" />
                )}
                {slot.captured ? (
                  <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-success">
                    <MapPin className="h-3 w-3" />
                    {t.underwriting.geoStamped}
                  </span>
                ) : null}
              </div>
              <div>
                <p className="text-xs font-semibold leading-tight text-ink">
                  {fiLabels[slot.id]}
                </p>
                <p className="mt-0.5 text-[10px] text-ink-muted">
                  {slot.captured ? slot.geoTag : t.underwriting.captureGeoPhoto}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
