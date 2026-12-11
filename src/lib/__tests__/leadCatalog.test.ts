import { describe, expect, test } from "bun:test";
import {
  CHANNEL_PARTNERS,
  MGHF_BRANCHES,
  SOURCING_CHANNELS,
  checkPhoneDedupe,
  createInitialLeadDraft,
  formatUppercasePan,
  resolvePincodeIntelligence,
  validateLeadField,
} from "@/lib/leadCatalog";
import type { Lead } from "@/types/los";

describe("Stage 1 Lead Catalog & Rules", () => {
  test("defines all 8 required sourcing channels and gates partner filing to DSA & Connector", () => {
    expect(SOURCING_CHANNELS.length).toBe(8);
    expect(SOURCING_CHANNELS.map((c) => c.label)).toEqual([
      "DST (Direct Sales)",
      "DSA",
      "Connector",
      "Branch Walk-in",
      "Website / Digital",
      "Builder Tie-up",
      "Existing Customer Referral",
      "Self",
    ]);

    const partnerChannels = SOURCING_CHANNELS.filter((c) => c.requiresPartner).map((c) => c.id);
    expect(partnerChannels).toEqual(["dsa", "connector"]);
    expect(CHANNEL_PARTNERS.some((p) => p.partnerType === "DSA")).toBe(true);
    expect(CHANNEL_PARTNERS.some((p) => p.partnerType === "Connector")).toBe(true);
  });

  test("attaches geocoded pinpoint address & GPS coordinates behind every branch", () => {
    expect(MGHF_BRANCHES.length).toBeGreaterThanOrEqual(4);
    for (const branch of MGHF_BRANCHES) {
      expect(branch.pinpointAddress.length).toBeGreaterThan(10);
      expect(Number(branch.lat)).toBeGreaterThan(0);
      expect(Number(branch.lng)).toBeGreaterThan(0);
    }
  });

  test("detects initial phone duplicates against existing leads", () => {
    const sampleLeads = [
      {
        id: "lead-1",
        leadNo: "55500101288",
        customerName: "Divy Sharma",
        phone: "8815672155",
      } as Lead,
    ];
    expect(checkPhoneDedupe("8815672155", sampleLeads)).toEqual({
      duplicate: true,
      matchingLeadName: "Divy Sharma",
      matchingLeadNo: "55500101288",
    });
    expect(checkPhoneDedupe("9999988888", sampleLeads)).toEqual({ duplicate: false });
  });

  test("resolves Indian pincodes internally to city, state, and serviceability", () => {
    expect(resolvePincodeIntelligence("302019")).toEqual({
      city: "Jaipur",
      state: "Rajasthan",
      serviceable: true,
      zone: "Urban",
    });
    expect(resolvePincodeIntelligence("411057")?.city).toBe("Pune");
    expect(resolvePincodeIntelligence("999999")?.serviceable).toBe(false);
    expect(resolvePincodeIntelligence("123")).toBeNull();
  });

  test("masks PAN uppercase cleanly and validates inline fields on blur", () => {
    expect(formatUppercasePan("abcde-1234fxyz")).toBe("ABCDE1234F");

    const draft = createInitialLeadDraft();
    expect(validateLeadField("phone", { ...draft, phone: "12345" })).toBeDefined();
    expect(validateLeadField("phone", { ...draft, phone: "9829088421" })).toBeUndefined();
    expect(validateLeadField("panNumber", { ...draft, panNumber: "BADPAN" })).toBeDefined();
    expect(
      validateLeadField("panNumber", { ...draft, panNumber: "ABCDE1234F" })
    ).toBeUndefined();
  });
});
