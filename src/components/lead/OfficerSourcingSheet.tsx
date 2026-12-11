"use client";

import { useMemo } from "react";
import { MapPin } from "lucide-react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import {
  SmoothSelectSheet,
  type SmoothSelectOption,
} from "@/components/ui/SmoothSelectSheet";
import { useTranslation } from "@/i18n/LocaleProvider";
import {
  CHANNEL_PARTNERS,
  MGHF_BRANCHES,
  SOURCING_CHANNELS,
  type SourcingChannelId,
} from "@/lib/leadCatalog";

type OfficerSourcingSheetProps = {
  open: boolean;
  onClose: () => void;
  sourcingChannelId: string;
  partnerId: string;
  branchId: string;
  onChange: (patch: {
    sourcingChannelId?: string;
    partnerId?: string;
    branchId?: string;
  }) => void;
};

/**
 * Quiet secondary sheet accessed via top-right "Officer" button so non-tech end users
 * never encounter DST/DSA codes or branch GPS metadata during onboarding.
 */
export function OfficerSourcingSheet({
  open,
  onClose,
  sourcingChannelId,
  partnerId,
  branchId,
  onChange,
}: OfficerSourcingSheetProps) {
  const { t } = useTranslation();

  const selectedChannel = useMemo(
    () =>
      SOURCING_CHANNELS.find((c) => c.id === sourcingChannelId) ?? SOURCING_CHANNELS[0],
    [sourcingChannelId]
  );

  const selectedBranch = useMemo(
    () => MGHF_BRANCHES.find((b) => b.id === branchId) ?? MGHF_BRANCHES[0],
    [branchId]
  );

  const channelOptions: SmoothSelectOption<SourcingChannelId>[] = useMemo(
    () =>
      SOURCING_CHANNELS.map((c) => ({
        value: c.id,
        label: c.label,
        subtitle: c.hint,
        badge: c.code,
      })),
    []
  );

  const partnerOptions: SmoothSelectOption[] = useMemo(() => {
    const list =
      sourcingChannelId === "dsa"
        ? CHANNEL_PARTNERS.filter((p) => p.partnerType === "DSA")
        : sourcingChannelId === "connector"
          ? CHANNEL_PARTNERS.filter((p) => p.partnerType === "Connector")
          : CHANNEL_PARTNERS;
    return list.map((p) => ({
      value: p.id,
      label: p.name,
      subtitle: `${p.city} · ${p.activeFiles} active`,
      badge: p.id,
      searchKeywords: `${p.id} ${p.name} ${p.city}`,
    }));
  }, [sourcingChannelId]);

  const branchOptions: SmoothSelectOption[] = useMemo(
    () =>
      MGHF_BRANCHES.map((b) => ({
        value: b.id,
        label: b.name,
        subtitle: b.pinpointAddress,
        badge: `ID ${b.code}`,
        searchKeywords: `${b.id} ${b.code} ${b.name} ${b.city}`,
      })),
    []
  );

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={t.leadWizard.officerSheetTitle}
      subtitle={t.leadWizard.officerSheetSub}
    >
      <div className="space-y-4">
        <SmoothSelectSheet
          id="officer-sourcing-channel"
          label={t.leadIntake.sourcingChannelLabel}
          value={sourcingChannelId as SourcingChannelId}
          options={channelOptions}
          onChange={(nextId) => onChange({ sourcingChannelId: nextId, partnerId: "" })}
          searchable
          searchPlaceholder={t.leadIntake.searchChannelPlaceholder}
        />

        {selectedChannel.requiresPartner ? (
          <SmoothSelectSheet
            id="officer-partner"
            label={t.leadIntake.partnerLabel}
            placeholder={t.leadIntake.searchPartnerPlaceholder}
            value={partnerId}
            options={partnerOptions}
            onChange={(val) => onChange({ partnerId: val })}
            searchable
            searchPlaceholder={t.leadIntake.searchPartnerPlaceholder}
          />
        ) : null}

        <SmoothSelectSheet
          id="officer-branch"
          label={t.leadIntake.branchLabel}
          value={branchId}
          options={branchOptions}
          onChange={(val) => onChange({ branchId: val })}
          searchable
          searchPlaceholder={t.leadIntake.searchBranchPlaceholder}
        />

        <div className="rounded-xl border border-success/25 bg-success-tint/35 px-3 py-2.5 text-xs">
          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            <div>
              <p className="font-bold text-success">{t.leadIntake.branchGeoStored}</p>
              <p className="mt-0.5 text-ink">{selectedBranch.pinpointAddress}</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[48px] w-full rounded-xl bg-brand px-4 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          {t.common.ok}
        </button>
      </div>
    </BottomSheet>
  );
}
