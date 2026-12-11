import { PHONE_REGEX, PINCODE_REGEX } from "@/lib/formatters";
import { findLoanProductById, productHasEndUse } from "@/config/loanProducts";
import { SOURCING_CHANNELS } from "@/lib/leadCatalog";
import type {
  LeadDraftState,
  LeadEntryPath,
  LeadFlowStepId,
  StaffRole,
} from "@/types/los";

export const MAX_ACCEPTABLE_GPS_ACCURACY_METERS = 100;

export const FLOW_STEPS_BY_PATH: Record<LeadEntryPath, LeadFlowStepId[]> = {
  bm_quick: ["s1_customer_mobile", "s2_product_lead_type", "s3_sourcing", "bm_assign"],
  so_20sec: ["s1_customer_mobile", "s2_product_lead_type", "s3_sourcing"],
  so_full: [
    "f1_branch_sourcing",
    "f2_product_lead_type",
    "f3_mobile_consent_kyc",
    "f4_customer_details",
    "f5_live_capture",
    "f6_ownership",
  ],
};

export type LeadFlowMachineState = {
  role: StaffRole;
  showSoChooser: boolean;
  path: LeadEntryPath;
  stepIndex: number;
  completed: boolean;
  dirty: boolean;
};

export type LeadFlowAction =
  | { type: "INIT_ROLE"; role: StaffRole }
  | { type: "SELECT_SO_PATH"; path: "so_20sec" | "so_full" }
  | { type: "HYDRATE_PROGRESS"; path: LeadEntryPath; stepIndex: number; showSoChooser: boolean }
  | { type: "ADVANCE"; draft: LeadDraftState }
  | { type: "GO_BACK" }
  | { type: "MARK_DIRTY" }
  | { type: "MARK_DONE" }
  | { type: "RESET"; role: StaffRole };

export function createInitialMachineState(role: StaffRole): LeadFlowMachineState {
  if (role === "bm") {
    return {
      role,
      showSoChooser: false,
      path: "bm_quick",
      stepIndex: 0,
      completed: false,
      dirty: false,
    };
  }
  return {
    role,
    showSoChooser: true,
    path: "so_full",
    stepIndex: 0,
    completed: false,
    dirty: false,
  };
}

export function getActiveStepId(state: LeadFlowMachineState): LeadFlowStepId {
  if (state.completed) return "done";
  const steps = FLOW_STEPS_BY_PATH[state.path];
  return steps[Math.min(Math.max(0, state.stepIndex), steps.length - 1)];
}

export function getStepProgressMeta(state: LeadFlowMachineState): {
  current: number;
  total: number;
  stepId: LeadFlowStepId;
} {
  const steps = FLOW_STEPS_BY_PATH[state.path];
  return {
    current: Math.min(state.stepIndex + 1, steps.length),
    total: steps.length,
    stepId: getActiveStepId(state),
  };
}

/** Strict non-skippable forward validation gate per screen (Revision 2). */
export function canAdvanceFromStep(
  stepId: LeadFlowStepId,
  draft: LeadDraftState
): boolean {
  switch (stepId) {
    case "s1_customer_mobile": {
      const hasName = Boolean((draft.customerNameSingle ?? "").trim().length >= 2);
      const hasValidPhone = PHONE_REGEX.test(draft.phone.trim());
      if (!hasName || !hasValidPhone) return false;
      if (draft.consentMode === "remote_link") return true;
      return Boolean(draft.dncConsentLog);
    }

    case "s2_product_lead_type":
    case "f2_product_lead_type": {
      if (!draft.productCategoryId || !draft.subCategoryId) return false;
      const product = findLoanProductById(draft.productCategoryId);
      if (productHasEndUse(product) && !draft.endUse) return false;
      if (!Number.isFinite(draft.requestedAmount) || draft.requestedAmount < 50_000) {
        return false;
      }
      // Strict Revision 2 rule: Lead Type MUST be manually chosen (never auto-set)
      const chosenType = draft.leadType ?? draft.nature;
      return chosenType === "hot" || chosenType === "warm" || chosenType === "cold";
    }

    case "s3_sourcing": {
      if (!draft.sourcingChannelId) return false;
      const ch = SOURCING_CHANNELS.find((c) => c.id === draft.sourcingChannelId);
      if (ch?.requiresPartner && !draft.partnerId) return false;
      return true;
    }

    case "f1_branch_sourcing": {
      if (!draft.branchId || !draft.sourcingChannelId) return false;
      const ch = SOURCING_CHANNELS.find((c) => c.id === draft.sourcingChannelId);
      if (ch?.requiresPartner && !draft.partnerId) return false;
      return true;
    }

    case "f3_mobile_consent_kyc": {
      if (!PHONE_REGEX.test(draft.phone.trim())) return false;
      if (draft.consentMode === "remote_link") {
        if (draft.kyc_mode === "DIGILOCKER" || draft.verificationMode === "digilocker") {
          return draft.digiLockerStatus === "pulled";
        }
        return true;
      }
      if (!draft.dncConsentChecked) return false;
      const consentDone = Boolean(draft.b2OtpVerified || draft.dncConsentLog);
      if (!consentDone) return false;
      if (draft.kyc_mode === "DIGILOCKER" || draft.verificationMode === "digilocker") {
        return draft.digiLockerStatus === "pulled";
      }
      return true;
    }

    case "f4_customer_details": {
      const hasIdentity =
        Boolean(draft.firstName.trim()) &&
        Boolean(draft.lastName.trim()) &&
        Boolean(draft.dob?.trim()) &&
        Boolean(draft.gender);
      const permOk =
        Boolean(draft.permanentAddress.trim()) &&
        PINCODE_REGEX.test(draft.permanentPincode.trim());
      if (!hasIdentity || !permOk) return false;

      if (draft.presentSameAsPermanent) return true;
      return Boolean(
        draft.presentAddress.trim() && PINCODE_REGEX.test(draft.presentPincode.trim())
      );
    }

    case "f5_live_capture": {
      const selfie = draft.liveCaptures?.selfie;
      if (!selfie) return false;
      if (selfie.accuracyMeters > MAX_ACCEPTABLE_GPS_ACCURACY_METERS) {
        return false;
      }
      return Boolean(selfie.imageDataUrl);
    }

    case "bm_assign":
    case "f6_ownership":
      return Boolean(draft.assignedOfficerId);

    case "done":
      return true;
  }
}

/** Pure deterministic finite-state reducer guaranteeing no skipping between steps. */
export function leadFlowReducer(
  state: LeadFlowMachineState,
  action: LeadFlowAction
): LeadFlowMachineState {
  switch (action.type) {
    case "INIT_ROLE":
      return createInitialMachineState(action.role);

    case "SELECT_SO_PATH":
      return {
        ...state,
        showSoChooser: false,
        path: action.path,
        stepIndex: 0,
        completed: false,
      };

    case "HYDRATE_PROGRESS":
      return {
        ...state,
        path: action.path,
        stepIndex: Math.min(
          Math.max(0, action.stepIndex),
          FLOW_STEPS_BY_PATH[action.path].length - 1
        ),
        showSoChooser: action.showSoChooser,
      };

    case "MARK_DIRTY":
      return state.dirty ? state : { ...state, dirty: true };

    case "ADVANCE": {
      if (state.showSoChooser || state.completed) return state;
      const activeId = getActiveStepId(state);
      if (!canAdvanceFromStep(activeId, action.draft)) {
        return state;
      }
      const steps = FLOW_STEPS_BY_PATH[state.path];
      if (state.stepIndex + 1 >= steps.length) {
        return { ...state, completed: true };
      }
      return { ...state, stepIndex: state.stepIndex + 1, dirty: true };
    }

    case "GO_BACK": {
      if (state.completed) return state;
      if (state.stepIndex > 0) {
        return { ...state, stepIndex: state.stepIndex - 1 };
      }
      if (state.role === "sales_officer" && !state.showSoChooser) {
        return { ...state, showSoChooser: true };
      }
      return state;
    }

    case "MARK_DONE":
      return { ...state, completed: true };

    case "RESET":
      return createInitialMachineState(action.role);
  }
}
