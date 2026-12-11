export type RegClass = "HOUSING_INDIVIDUAL" | "NON_HOUSING";

export type LoanProductRegRule = RegClass | "DERIVE_FROM_PURPOSE" | "DERIVE_FROM_END_USE";

export type LoanProductConfig = {
  readonly id: string;
  readonly label: string;
  readonly regClass: LoanProductRegRule;
  readonly purposes: readonly string[];
  readonly endUse?: readonly string[];
};

/**
 * Config-driven MGHF loan taxonomy (single file or API-backed so credit policy can update
 * offerings without touching UI screens). Ordered intentionally for tap-card rendering.
 */
export const LOAN_PRODUCTS = [
  {
    id: "HL_PURCHASE",
    label: "Home Loan (Purchase)",
    regClass: "HOUSING_INDIVIDUAL",
    purposes: [
      "Ready-to-move (from builder)",
      "Resale (secondary market)",
      "Under-construction (builder project)",
      "Allotment (development authority / society)",
    ],
  },
  {
    id: "HL_CONSTRUCTION",
    label: "Home Construction (Self-Construction)",
    regClass: "HOUSING_INDIVIDUAL",
    purposes: ["Construction on own plot", "Reconstruction of existing house"],
  },
  {
    id: "PLOT",
    label: "Plot Loan",
    regClass: "HOUSING_INDIVIDUAL", // confirm credit policy: plot-only
    purposes: ["Plot purchase", "Plot purchase + construction (composite)"], // may need construction-within-timeline rule
  },
  {
    id: "HL_EXTENSION",
    label: "Home Extension",
    regClass: "HOUSING_INDIVIDUAL",
    purposes: ["Additional room", "Additional floor"],
  },
  {
    id: "HL_IMPROVEMENT",
    label: "Home Improvement (Repair & Renovation)",
    regClass: "HOUSING_INDIVIDUAL",
    purposes: ["Repair", "Renovation / upgrade"],
  },
  {
    id: "BT",
    label: "Balance Transfer",
    regClass: "HOUSING_INDIVIDUAL",
    purposes: ["Balance transfer only", "Balance transfer + top-up"],
  },
  {
    id: "TOPUP",
    label: "Top-up Loan (existing MGHF customer)",
    regClass: "DERIVE_FROM_PURPOSE",
    purposes: ["Housing purpose (renovation / extension)", "Other purpose"],
  },
  {
    id: "LAP",
    label: "Loan Against Property (LAP)",
    regClass: "DERIVE_FROM_END_USE",
    purposes: ["Residential property", "Commercial property (shop / office)"],
    endUse: [
      "Purchase / improve a property (-> HOUSING_INDIVIDUAL)",
      "Business",
      "Education / medical",
      "Other (-> NON_HOUSING)",
    ],
  },
  {
    id: "NR_PROPERTY",
    label: "Non-Residential Property Loan",
    regClass: "NON_HOUSING",
    purposes: ["Purchase of shop / office", "Construction of shop / office"],
  },
  {
    id: "STOCK",
    label: "Business Loan against Stock (Shop)",
    regClass: "NON_HOUSING",
    purposes: ["Working capital against stock"], // confirm MGHF permits and offers this
  },
] as const satisfies readonly LoanProductConfig[];

export type LoanProductId = (typeof LOAN_PRODUCTS)[number]["id"];
export type LoanProductItem = (typeof LOAN_PRODUCTS)[number];

export type ProductPolicyMeta = {
  defaultTenureMonths: number;
  scheme: string;
  pmayEligible: boolean;
  iconKey:
    | "home_purchase"
    | "construction"
    | "plot"
    | "extension"
    | "improvement"
    | "bt"
    | "topup"
    | "lap"
    | "nr_property"
    | "stock";
  enabled?: boolean;
};

export const PRODUCT_POLICY_META: Record<LoanProductId, ProductPolicyMeta> = {
  HL_PURCHASE: {
    defaultTenureMonths: 180,
    scheme: "Micro Housing (EWS/LIG)",
    pmayEligible: true,
    iconKey: "home_purchase",
    enabled: true,
  },
  HL_CONSTRUCTION: {
    defaultTenureMonths: 180,
    scheme: "Micro Housing (EWS/LIG)",
    pmayEligible: true,
    iconKey: "construction",
    enabled: true,
  },
  PLOT: {
    defaultTenureMonths: 120,
    scheme: "Micro Housing (EWS/LIG)",
    pmayEligible: false,
    iconKey: "plot",
    enabled: true,
  },
  HL_EXTENSION: {
    defaultTenureMonths: 120,
    scheme: "Micro Housing (EWS/LIG)",
    pmayEligible: true,
    iconKey: "extension",
    enabled: true,
  },
  HL_IMPROVEMENT: {
    defaultTenureMonths: 84,
    scheme: "Micro Housing (EWS/LIG)",
    pmayEligible: true,
    iconKey: "improvement",
    enabled: true,
  },
  BT: {
    defaultTenureMonths: 180,
    scheme: "Micro Housing (EWS/LIG)",
    pmayEligible: false,
    iconKey: "bt",
    enabled: true,
  },
  TOPUP: {
    defaultTenureMonths: 120,
    scheme: "MGHF Existing Customer",
    pmayEligible: false,
    iconKey: "topup",
    enabled: true,
  },
  LAP: {
    defaultTenureMonths: 84,
    scheme: "MSME / Secured LAP",
    pmayEligible: false,
    iconKey: "lap",
    enabled: true,
  },
  NR_PROPERTY: {
    defaultTenureMonths: 84,
    scheme: "Commercial / Shop Premises",
    pmayEligible: false,
    iconKey: "nr_property",
    enabled: true,
  },
  STOCK: {
    defaultTenureMonths: 48,
    scheme: "MSME Shop Working Capital",
    pmayEligible: false,
    iconKey: "stock",
    enabled: true,
  },
};

export function getActiveLoanProducts(): readonly LoanProductItem[] {
  return LOAN_PRODUCTS.filter((p) => PRODUCT_POLICY_META[p.id].enabled !== false);
}

export function findLoanProductById(id: string): LoanProductItem {
  return LOAN_PRODUCTS.find((p) => p.id === id) ?? LOAN_PRODUCTS[0];
}

export function productHasEndUse(
  product: LoanProductConfig
): product is LoanProductConfig & { readonly endUse: readonly string[] } {
  return Array.isArray(product.endUse) && product.endUse.length > 0;
}

/** Strips silent regulatory annotations when rendering end-use chips in UI. */
export function formatEndUseChipLabel(rawEndUse: string): string {
  return rawEndUse
    .replace(/\s*\(->\s*(HOUSING_INDIVIDUAL|NON_HOUSING)\)\s*/gi, "")
    .trim();
}

/** Silently resolves regulatory reporting class from product, purpose, and end-use. */
export function resolveRegClass(
  productId: string,
  purpose?: string,
  endUse?: string
): RegClass {
  const product = findLoanProductById(productId);
  if (product.regClass === "HOUSING_INDIVIDUAL") return "HOUSING_INDIVIDUAL";
  if (product.regClass === "NON_HOUSING") return "NON_HOUSING";

  if (product.regClass === "DERIVE_FROM_PURPOSE") {
    return (purpose ?? "").toLowerCase().includes("housing purpose")
      ? "HOUSING_INDIVIDUAL"
      : "NON_HOUSING";
  }

  // DERIVE_FROM_END_USE (LAP)
  const eu = (endUse ?? "").toLowerCase();
  if (eu.includes("housing_individual") || eu.includes("purchase / improve")) {
    return "HOUSING_INDIVIDUAL";
  }
  return "NON_HOUSING";
}
