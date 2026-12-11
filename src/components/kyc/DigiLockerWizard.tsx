"use client";

import {
  DigiLockerDocumentPicker,
  type DigiLockerPullCompletePayload,
} from "@/components/kyc/DigiLockerDocumentPicker";
import type { ConsentApplicantContext } from "@/lib/kycGateway";
import type { DigiLockerIssuedDoc } from "@/types/los";

type DigiLockerWizardProps = {
  defaultPhone: string;
  applicantName?: string;
  leadId?: string;
  applicationId?: string;
  address?: string;
  panHint?: string;
  initialDone: boolean;
  existingDocs?: DigiLockerIssuedDoc[];
  onComplete: (payload: DigiLockerPullCompletePayload) => void;
};

/**
 * Officer-facing DigiLocker step wizard powered by the unified Signzy multi-document
 * `DigiLockerDocumentPicker`. Keeps prop signature clean for KYC overview sheets.
 */
export function DigiLockerWizard({
  defaultPhone,
  applicantName = "Applicant",
  leadId = "LEAD-OFFICER",
  applicationId,
  address,
  panHint,
  initialDone,
  existingDocs,
  onComplete,
}: DigiLockerWizardProps) {
  const applicantContext: ConsentApplicantContext = {
    leadId,
    applicationId,
    customerName: applicantName,
    phone: defaultPhone,
    address,
    panHint,
  };

  return (
    <DigiLockerDocumentPicker
      mode="officer"
      applicantContext={applicantContext}
      initialPulledDocs={existingDocs}
      skipAuthorize={initialDone}
      onComplete={onComplete}
    />
  );
}
