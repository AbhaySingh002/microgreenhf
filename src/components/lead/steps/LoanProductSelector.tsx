"use client";

import { useMemo, useState } from "react";
import { Lock } from "lucide-react";
import { IndianCurrencyInput } from "@/components/ui/IndianCurrencyInput";
import {
  SmoothSelectSheet,
  type SmoothSelectOption,
} from "@/components/ui/SmoothSelectSheet";
import {
  PRODUCT_POLICY_META,
  findLoanProductById,
  formatEndUseChipLabel,
  getActiveLoanProducts,
  productHasEndUse,
} from "@/config/loanProducts";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import type { LeadDraftState, LeadTemperature } from "@/types/los";

type LoanProductSelectorProps = {
  idPrefix: string;
  draft: LeadDraftState;
  onPatch: (patch: Partial<LeadDraftState>) => void;
  showTenurePill?: boolean;
};

/**
 * Config-driven Product -> Purpose -> optional End-Use -> Requested Amount ->
 * Required Manual Lead Type (Hot / Warm / Cold), rendered as consistent BottomSheet
 * dropdowns (`SmoothSelectSheet`) matching Branch selection.
 */
export function LoanProductSelector({
  idPrefix,
  draft,
  onPatch,
  showTenurePill = false,
}: LoanProductSelectorProps) {
  const { t } = useTranslation();
  const [amountTouched, setAmountTouched] = useState(false);

  const products = useMemo(() => getActiveLoanProducts(), []);
  const selectedProduct = useMemo(
    () => findLoanProductById(draft.productCategoryId),
    [draft.productCategoryId]
  );
  const policyMeta = PRODUCT_POLICY_META[selectedProduct.id];
  const hasEndUse = productHasEndUse(selectedProduct);
  const chosenLeadType = draft.leadType ?? draft.nature ?? "";

  const productOptions: SmoothSelectOption[] = useMemo(
    () =>
      products.map((prod) => ({
        value: prod.id,
        label: prod.label,
        subtitle: prod.purposes[0],
        searchKeywords: `${prod.label} ${prod.purposes.join(" ")}`,
      })),
    [products]
  );

  const purposeOptions: SmoothSelectOption[] = useMemo(
    () =>
      selectedProduct.purposes.map((purpose) => ({
        value: purpose,
        label: purpose,
      })),
    [selectedProduct]
  );

  const endUseOptions: SmoothSelectOption[] = useMemo(() => {
    if (!productHasEndUse(selectedProduct)) return [];
    return selectedProduct.endUse.map((eu) => ({
      value: eu,
      label: formatEndUseChipLabel(eu),
    }));
  }, [selectedProduct]);

  const leadTypeOptions: SmoothSelectOption<LeadTemperature>[] = useMemo(
    () => [
      {
        value: "hot",
        label: t.applications.hot,
        subtitle: t.leadFlows.leadTypeHotHelper,
      },
      {
        value: "warm",
        label: t.applications.warm,
        subtitle: t.leadFlows.leadTypeWarmHelper,
      },
      {
        value: "cold",
        label: t.applications.cold,
        subtitle: t.leadFlows.leadTypeColdHelper,
      },
    ],
    [t]
  );

  const amountErr =
    amountTouched && draft.requestedAmount < 50_000 ? t.addLead.errAmount : undefined;

  return (
    <div className="space-y-4">
      {/* Card 1: Product, Sub-Category (Purpose) & Conditional End-Use Dropdowns */}
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <SmoothSelectSheet
          id={`${idPrefix}-product`}
          label={t.leadIntake.productCategoryLabel}
          placeholder={t.leadFlows.selectProductPlaceholder}
          value={draft.productCategoryId}
          options={productOptions}
          onChange={(productId) => {
            const nextProd = findLoanProductById(productId);
            onPatch({
              productCategoryId: nextProd.id,
              subCategoryId: nextProd.purposes[0] ?? "",
              endUse: productHasEndUse(nextProd) ? nextProd.endUse[0] : undefined,
            });
          }}
          searchable
          searchPlaceholder={t.leadFlows.searchProductPlaceholder}
          required
        />

        <SmoothSelectSheet
          id={`${idPrefix}-purpose`}
          label={t.leadFlows.purposeLabel}
          placeholder={t.leadFlows.selectPurposePlaceholder}
          value={draft.subCategoryId}
          options={purposeOptions}
          onChange={(subCategoryId) => onPatch({ subCategoryId })}
          searchable={selectedProduct.purposes.length > 4}
          required
        />

        {hasEndUse ? (
          <SmoothSelectSheet
            id={`${idPrefix}-enduse`}
            label={t.leadFlows.endUseLabel}
            placeholder={t.leadFlows.selectEndUsePlaceholder}
            value={draft.endUse ?? ""}
            options={endUseOptions}
            onChange={(endUse) => onPatch({ endUse })}
            searchable={false}
            required
          />
        ) : null}
      </div>

      {/* Card 2: Requested Amount (+ optional read-only Tenure pill in F2) */}
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <IndianCurrencyInput
          id={`${idPrefix}-amount`}
          label={t.addLead.requestedAmount}
          value={draft.requestedAmount}
          onChange={(requestedAmount) => onPatch({ requestedAmount })}
          onBlur={() => setAmountTouched(true)}
          required
          error={amountErr}
        />

        <div className="grid grid-cols-4 gap-2">
          {[300_000, 500_000, 800_000, 1_200_000].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => onPatch({ requestedAmount: amt })}
              className={cn(
                "min-h-[44px] rounded-xl border font-mono text-xs font-bold tabular-nums",
                draft.requestedAmount === amt
                  ? "border-brand bg-brand-tint text-brand"
                  : "border-border bg-surface-subtle text-ink"
              )}
            >
              ₹{(amt / 100_000).toFixed(0)}L
            </button>
          ))}
        </div>

        {showTenurePill ? (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-subtle/60 px-3 py-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
              <Lock className="h-3.5 w-3.5 text-brand" aria-hidden="true" />
              {policyMeta.defaultTenureMonths}m (
              {Math.round(policyMeta.defaultTenureMonths / 12)} Yrs)
            </span>
            <span className="text-[11px] font-medium text-ink-muted">
              {t.leadFlows.b4TenurePill}
            </span>
          </div>
        ) : null}
      </div>

      {/* Card 3: Required Manual Lead Type Dropdown (Hot / Warm / Cold) */}
      <div className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
        <SmoothSelectSheet<LeadTemperature | "">
          id={`${idPrefix}-lead-type`}
          label={t.leadFlows.leadTypeLabel}
          placeholder={t.leadFlows.selectLeadTypePlaceholder}
          value={chosenLeadType}
          options={leadTypeOptions}
          onChange={(next) => {
            if (!next) return;
            onPatch({ leadType: next, nature: next });
          }}
          searchable={false}
          required
          helperText={!chosenLeadType ? t.leadFlows.leadTypeSub : undefined}
        />
      </div>
    </div>
  );
}
