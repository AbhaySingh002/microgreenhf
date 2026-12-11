import type { Locale, LosStageId } from "@/types/los";

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

const INR_DECIMAL_FORMATTER = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** Format numeric INR values using Indian lakh/crore comma grouping. */
export function formatInr(amount: number, withDecimals = false): string {
  if (!Number.isFinite(amount)) return "₹0";
  const formatted = withDecimals
    ? INR_DECIMAL_FORMATTER.format(amount)
    : INR_FORMATTER.format(Math.round(amount));
  return `₹${formatted}`;
}

/** Format compact Indian rupee shorthand (e.g. ₹6.00 L, ₹12.50 L). */
export function formatInrCompact(amount: number, locale: Locale): string {
  if (amount >= 10_000_000) {
    const cr = (amount / 10_000_000).toFixed(2);
    const unit = locale === "hi" ? "करोड़" : locale === "mr" ? "कोटी" : "Cr";
    return `₹${cr} ${unit}`;
  }
  if (amount >= 100_000) {
    const l = (amount / 100_000).toFixed(2);
    const unit = locale === "hi" ? "लाख" : locale === "mr" ? "लाख" : "L";
    return `₹${l} ${unit}`;
  }
  return formatInr(amount);
}

const ONES_EN = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];
const TENS_EN = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

function twoDigitsEn(n: number): string {
  if (n < 20) return ONES_EN[n] ?? "";
  const t = Math.floor(n / 10);
  const o = n % 10;
  return `${TENS_EN[t] ?? ""}${o ? ` ${ONES_EN[o]}` : ""}`.trim();
}

function threeDigitsEn(n: number): string {
  const h = Math.floor(n / 100);
  const rem = n % 100;
  const parts: string[] = [];
  if (h > 0) parts.push(`${ONES_EN[h]} Hundred`);
  if (rem > 0) parts.push(twoDigitsEn(rem));
  return parts.join(" ").trim();
}

/** Convert integer INR amounts into readable Indian numbering words (EN/HI/MR). */
export function amountToIndianWords(amount: number, locale: Locale): string {
  const value = Math.floor(Math.abs(amount));
  if (!Number.isFinite(value) || value === 0) return "";
  if (locale === "hi" || locale === "mr") {
    if (value >= 10_000_000) {
      const unit = locale === "hi" ? "करोड़" : "कोटी";
      return `${(value / 10_000_000).toFixed(2)} ${unit}`;
    }
    if (value >= 100_000) {
      return `${(value / 100_000).toFixed(2).replace(/\.00$/, "")} लाख`;
    }
    if (value >= 1_000) {
      const unit = locale === "hi" ? "हज़ार" : "हजार";
      return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")} ${unit}`;
    }
    return `${value}`;
  }

  const crore = Math.floor(value / 10_000_000);
  const lakh = Math.floor((value % 10_000_000) / 100_000);
  const thousand = Math.floor((value % 100_000) / 1_000);
  const rest = value % 1_000;

  const chunks: string[] = [];
  if (crore > 0) chunks.push(`${twoDigitsEn(crore)} Crore`);
  if (lakh > 0) chunks.push(`${twoDigitsEn(lakh)} Lakh`);
  if (thousand > 0) chunks.push(`${twoDigitsEn(thousand)} Thousand`);
  if (rest > 0) chunks.push(threeDigitsEn(rest));
  return chunks.join(" ").trim();
}

/** Compute standard reducing-balance monthly EMI rounded to nearest rupee. */
export function calculateEmi(principal: number, annualRatePct: number, tenureMonths: number): number {
  if (principal <= 0 || tenureMonths <= 0) return 0;
  if (annualRatePct <= 0) return Math.round(principal / tenureMonths);
  const r = annualRatePct / 12 / 100;
  const pow = Math.pow(1 + r, tenureMonths);
  return Math.round((principal * r * pow) / (pow - 1));
}

/** Compute RBI HFC maximum allowed LTV tier based on loan amount. */
export function getRbiMaxLtvPct(loanAmount: number): number {
  if (loanAmount <= 3_000_000) return 90;
  if (loanAmount <= 7_500_000) return 80;
  return 75;
}

/** Compute assessed monthly net business income from shop daily Cash + UPI turnover. */
export function computeShopAssessedIncome(params: {
  dailyCashSales: number;
  dailyUpiSales: number;
  operatingDaysPerMonth: number;
  tradeMarginPct: number;
}): { monthlyTurnover: number; assessedNetIncome: number } {
  const monthlyTurnover =
    (params.dailyCashSales + params.dailyUpiSales) * params.operatingDaysPerMonth;
  const assessedNetIncome = Math.round((monthlyTurnover * params.tradeMarginPct) / 100);
  return { monthlyTurnover, assessedNetIncome };
}

export const LOS_STAGE_ORDER: LosStageId[] = [
  "enquiry",
  "eligibility_check",
  "dde",
  "review",
  "pd",
  "recommendation",
  "sanction",
  "post_sanction",
  "disbursement_maker",
  "disbursement_checker",
  "disbursed",
];

export function getStageIndex(stage: LosStageId): number {
  const idx = LOS_STAGE_ORDER.indexOf(stage);
  return idx === -1 ? 0 : idx;
}

export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const PHONE_REGEX = /^[6-9][0-9]{9}$/;
export const PINCODE_REGEX = /^[1-9][0-9]{5}$/;
export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
