"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import {
  CheckCircle2,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  History,
  Link2,
  ListTodo,
  MapPin,
  Phone,
  ShieldCheck,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { MobileOtpConsentSheet } from "@/components/lead/MobileOtpConsentSheet";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ChipGroup } from "@/components/ui/ChipGroup";
import { StatusChip, TemperatureBadge } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { formatInr } from "@/lib/formatters";
import { cn } from "@/lib/cn";
import { kycGateway } from "@/lib/kycGateway";
import type { LeadTemperature } from "@/types/los";

type LeadTab = "applications" | "tasks" | "history";

export function LeadDetailView({ leadId }: { leadId: string }) {
  const { t } = useTranslation();
  const { getLeadById, applications, updateLeadType } = useLosStore();
  const lead = getLeadById(leadId);

  const [tab, setTab] = useState<LeadTab>("applications");
  const [otpOpen, setOtpOpen] = useState(false);
  const [editTypeOpen, setEditTypeOpen] = useState(false);
  const [draftType, setDraftType] = useState<LeadTemperature>(
    lead?.leadType ?? lead?.nature ?? "warm"
  );
  const [editTypeNote, setEditTypeNote] = useState("");

  if (!lead) {
    return (
      <div className="min-h-full bg-canvas">
        <AppHeader backHref="/" title="Lead" />
        <div className="p-6 text-center text-sm text-ink-muted">{t.common.noData}</div>
      </div>
    );
  }

  const linkedApps = applications.filter((a) => a.leadId === lead.id);
  const isDigiVerified =
    lead.kyc_mode === "DIGILOCKER" ||
    (!lead.kyc_mode && lead.consents.ckycDigiLocker);
  const currentLeadType: LeadTemperature = lead.leadType ?? lead.nature;
  const currentTypeLabel =
    currentLeadType === "hot"
      ? t.applications.hot
      : currentLeadType === "warm"
        ? t.applications.warm
        : t.applications.cold;

  return (
    <div className="relative flex min-h-full flex-col bg-canvas">
      <AppHeader backHref="/" title={lead.customerName} subtitle={`Lead #${lead.leadNo}`} />

      <div className="flex-1 space-y-4 px-3.5 pt-3.5 pb-24">
        {/* Main Lead Card */}
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold text-ink">{lead.customerName}</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <TemperatureBadge nature={currentLeadType} label={currentTypeLabel} />
                <StatusChip
                  variant={isDigiVerified ? "success" : "warning"}
                  label={
                    isDigiVerified
                      ? "DigiLocker verified"
                      : "Unverified (self-declared)"
                  }
                />
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setDraftType(currentLeadType);
                setEditTypeNote("");
                setEditTypeOpen(true);
              }}
              className="min-h-[44px] shrink-0 rounded-xl border border-border-strong bg-surface px-3 text-xs font-semibold text-brand hover:bg-brand-tint/40"
            >
              Edit Type
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-y-3 gap-x-4 text-xs">
            <div>
              <p className="text-ink-subtle">{t.leadDetail.leadNo}</p>
              <p className="mt-0.5 font-mono font-semibold text-ink tabular-nums">
                {lead.leadNo}
              </p>
            </div>
            <div>
              <p className="text-ink-subtle">{t.leadDetail.branch}</p>
              <p className="mt-0.5 font-semibold text-ink">{lead.branch}</p>
            </div>
            <div>
              <p className="text-ink-subtle">{t.leadDetail.spokeBranch}</p>
              <p className="mt-0.5 font-semibold text-ink">{lead.spokeBranch}</p>
            </div>
            <div>
              <p className="text-ink-subtle">{t.leadDetail.generatedBy}</p>
              <p className="mt-0.5 font-semibold text-ink">{lead.generatedBy}</p>
            </div>
            <div className="col-span-2">
              <p className="text-ink-subtle">{t.leadDetail.leadSource}</p>
              <p className="mt-0.5 font-semibold text-ink">
                {lead.sourcingChannel ?? lead.leadSource}
                {lead.channelPartnerId && lead.channelPartnerName
                  ? ` · ${lead.channelPartnerId} (${lead.channelPartnerName})`
                  : ""}
              </p>
            </div>
            {lead.branchAddress ? (
              <div className="col-span-2 rounded-xl border border-border bg-surface-subtle/60 px-2.5 py-2">
                <p className="text-[11px] font-semibold text-success">
                  {t.leadIntake.branchGeoStored}
                </p>
                <p className="mt-0.5 text-ink">{lead.branchAddress}</p>
                {lead.branchGeo ? (
                  <p className="mt-0.5 font-mono text-[10px] text-ink-muted tabular-nums">
                    GPS: {lead.branchGeo.lat}° N, {lead.branchGeo.lng}° E
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>

          <div className="mt-4 space-y-3 border-t border-border pt-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-ink-subtle">{t.leadDetail.phoneNumber}</p>
                <p className="mt-0.5 font-mono text-sm font-bold text-ink tabular-nums">
                  {lead.phone}
                </p>
              </div>
              {lead.phoneVerified ? (
                <StatusChip variant="success" label={t.common.verified} />
              ) : (
                <button
                  type="button"
                  onClick={() => setOtpOpen(true)}
                  className="rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white"
                >
                  {t.otpConsent.sendOtp}
                </button>
              )}
            </div>

            {lead.email ? (
              <div>
                <p className="text-ink-subtle">{t.leadIntake.emailLabel}</p>
                <p className="mt-0.5 font-mono text-xs font-semibold text-ink">{lead.email}</p>
              </div>
            ) : null}

            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-ink-subtle">{t.leadIntake.currentAddressLabel}</p>
                <p className="mt-0.5 font-medium text-ink">
                  {lead.address}
                  {lead.pincode ? ` (${lead.pincode})` : ""}
                </p>
                {lead.pincodeMeta ? (
                  <p className="mt-0.5 text-[11px] font-semibold text-success">
                    {lead.pincodeMeta.city}, {lead.pincodeMeta.state} · {lead.pincodeMeta.zone}
                  </p>
                ) : null}
                {lead.permanentAddress && lead.permanentAddress !== lead.address ? (
                  <p className="mt-1.5 text-ink-muted">
                    <span className="font-semibold text-ink-subtle">
                      {t.leadIntake.permanentAddressLabel}:{" "}
                    </span>
                    {lead.permanentAddress}
                    {lead.permanentPincode ? ` (${lead.permanentPincode})` : ""}
                  </p>
                ) : null}
              </div>
              <MapPin className="mt-1 h-4 w-4 shrink-0 text-brand" />
            </div>

            {lead.propertyFinalized ? (
              <div className="rounded-xl border border-border bg-surface-subtle/50 px-3 py-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-ink-subtle">{t.leadHub.propertyTypeLabel}</span>
                  <span className="font-bold text-ink">
                    {lead.propertyFinalized === "finalized"
                      ? lead.propertyType ?? t.leadHub.propertyFinalizedLabel
                      : t.leadHub.propertySearchingLabel}
                  </span>
                </div>
                {lead.existingEmisTotal && lead.existingEmisTotal > 0 ? (
                  <p className="mt-1 font-mono text-[11px] text-ink-muted tabular-nums">
                    {t.leadHub.obligationsSectionTitle}: {formatInr(lead.existingEmisTotal)}/mo
                  </p>
                ) : null}
              </div>
            ) : null}

            {linkedApps[0]?.coApplicants && linkedApps[0].coApplicants.length > 0 ? (
              <div className="space-y-1.5 rounded-xl border border-border bg-surface-subtle/40 px-3 py-2 text-xs">
                <span className="text-[11px] font-bold text-ink-muted">
                  {t.leadHub.coAppSectionTitle} ({linkedApps[0].coApplicants.length})
                </span>
                {linkedApps[0].coApplicants.map((co) => (
                  <div key={co.id} className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-ink">
                      {co.name} ({co.relation})
                    </span>
                    <span className="font-mono text-[11px] text-brand tabular-nums">
                      {formatInr(co.monthlyIncome)}/mo
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            {lead.dncConsentLog ? (
              <div className="rounded-xl border border-success/25 bg-success-tint/35 px-3 py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-success">
                    {t.leadIntake.consentLoggedBadge} · {lead.dncConsentLog.otpRef}
                  </span>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold text-success">
                    DNC Override ✓
                  </span>
                </div>
                <p className="mt-0.5 font-mono text-[10px] text-ink-muted">
                  {lead.dncConsentLog.acceptedAt} · {lead.dncConsentLog.deviceOrIp}
                </p>
              </div>
            ) : null}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-ink-subtle">{t.leadDetail.distanceFromBranch}</p>
                <p className="mt-0.5 font-semibold text-ink tabular-nums">
                  {lead.distanceKm} Km
                </p>
              </div>
              <div>
                <p className="text-ink-subtle">{t.leadDetail.createdDate}</p>
                <p className="mt-0.5 font-semibold text-ink">{lead.createdAt}</p>
              </div>
            </div>

            <div className="space-y-2 rounded-xl border border-border bg-surface-subtle/60 px-3 py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-medium text-ink">
                  <ShieldCheck className="h-4 w-4 text-brand" />
                  {t.otpConsent.consentTitle}
                </span>
                {lead.consents.bureauPull && lead.consents.ckycDigiLocker ? (
                  <div className="flex items-center gap-1.5">
                    <StatusChip
                      variant="success"
                      label={`${t.common.verified} (${lead.consents.consentLanguage.toUpperCase()})`}
                    />
                    <button
                      type="button"
                      onClick={() => setOtpOpen(true)}
                      className="text-[11px] font-semibold text-brand hover:underline"
                    >
                      {t.twoWayConsent.addMoreDocs}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setOtpOpen(true)}
                    className="rounded-lg bg-brand px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-dark"
                  >
                    {t.otpConsent.title}
                  </button>
                )}
              </div>

              {lead.consentSession ? (
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink-muted">
                    <Link2 className="h-3.5 w-3.5 text-brand" />
                    {lead.consentSession.status === "digilocker_completed"
                      ? t.twoWayConsent.linkStatusDone
                      : lead.consentSession.status === "otp_verified"
                        ? t.twoWayConsent.linkStatusOtp
                        : lead.consentSession.status === "opened"
                          ? t.twoWayConsent.linkStatusOpened
                          : kycGateway.isSessionExpired(lead.consentSession)
                            ? t.twoWayConsent.linkStatusExpired
                            : t.twoWayConsent.linkStatusSent}
                  </span>
                  <Link
                    href={lead.consentSession.shortUrl}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-brand hover:underline"
                  >
                    <span>{t.twoWayConsent.openDemoLink}</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                </div>
              ) : null}

              {linkedApps[0]?.kyc.digiLockerDocs && linkedApps[0].kyc.digiLockerDocs.length > 0 ? (
                <div className="flex flex-wrap gap-1 border-t border-border/70 pt-2">
                  {linkedApps[0].kyc.digiLockerDocs.map((doc) => (
                    <span
                      key={doc.docType}
                      className="rounded-md bg-success-tint px-2 py-0.5 text-[10px] font-bold text-success"
                    >
                      {doc.title.split("(")[0].trim()}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </section>

        {/* Sub-Tabs */}
        <div className="grid grid-cols-3 rounded-xl border border-border bg-surface p-1">
          {(
            [
              { id: "applications", label: t.leadDetail.tabApplications, icon: FileText },
              { id: "tasks", label: t.leadDetail.tabTasks, icon: ListTodo },
              { id: "history", label: t.leadDetail.tabHistory, icon: History },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={cn(
                  "relative z-10 flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors",
                  active ? "text-brand" : "text-ink-muted hover:text-ink"
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="lead-subtab"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                    className="absolute inset-0 -z-10 rounded-lg bg-brand-tint"
                  />
                ) : null}
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {tab === "applications" ? (
          <div className="space-y-2.5">
            {linkedApps.map((app) => (
              <Link
                key={app.id}
                href={`/applications/${app.id}`}
                className="block rounded-2xl border border-border bg-surface p-4 shadow-xs transition-all hover:border-brand/40"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-ink">{app.applicantName}</h2>
                    <TemperatureBadge
                      nature={app.nature}
                      label={
                        app.nature === "hot"
                          ? t.applications.hot
                          : app.nature === "warm"
                            ? t.applications.warm
                            : t.applications.cold
                      }
                    />
                  </div>
                  <StatusChip variant="brand" label={t.stages[app.stage]} />
                </div>
                <p className="mt-1 text-xs text-ink-muted">{app.branch}</p>
                <p className="mt-2 text-base font-bold text-ink tabular-nums">
                  {formatInr(app.requestedAmount, true)}
                </p>
                <div className="mt-2 flex items-center justify-between border-t border-border pt-2 text-xs">
                  <span className="text-ink-muted">{app.product}</span>
                  <span className="inline-flex items-center gap-1 font-mono font-semibold text-brand">
                    #{app.shortNo}
                    <ChevronRight className="h-4 w-4" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : null}

        {tab === "tasks" ? (
          <div className="space-y-2">
            {lead.tasks.length === 0 ? (
              <div className="rounded-2xl border border-border bg-surface p-6 text-center text-xs text-ink-muted">
                {t.common.noData}
              </div>
            ) : (
              lead.tasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-surface p-3 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-brand" />
                    <span className="font-medium text-ink">{task.title}</span>
                  </div>
                  <span className="shrink-0 text-ink-subtle">{task.dueDate}</span>
                </div>
              ))
            )}
          </div>
        ) : null}

        {tab === "history" ? (
          <div className="space-y-3">
            {lead.leadTypeHistory && lead.leadTypeHistory.length > 0 ? (
              <div className="space-y-2 rounded-2xl border border-border bg-surface p-3.5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-ink-muted">
                  Lead Type Change History
                </p>
                {lead.leadTypeHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2 rounded-xl border border-border/70 bg-surface-subtle/50 p-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-ink">
                        {item.from
                          ? `${item.from.toUpperCase()} -> ${item.to.toUpperCase()}`
                          : `Set to ${item.to.toUpperCase()}`}
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        {item.changedBy}
                        {item.note ? ` · ${item.note}` : ""}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] text-ink-subtle">
                      {item.changedAt}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            {lead.activities.map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-border bg-surface p-3 text-xs"
              >
                <div className="flex items-start gap-2">
                  <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                  <div>
                    <p className="font-semibold text-ink">{act.title}</p>
                    <p className="text-[11px] text-ink-muted">{act.actor}</p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] text-ink-subtle">{act.timestamp}</span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Sticky Footer — Direct 1-tap Open Application CTA */}
      <div className="sticky bottom-0 z-20 border-t border-border bg-surface/95 px-3.5 py-2.5 backdrop-blur-xs">
        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={`tel:${lead.phone}`}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-border-strong bg-surface text-sm font-semibold text-brand hover:bg-brand-tint"
          >
            <Phone className="h-4 w-4" />
            <span>{t.common.call}</span>
          </a>
          {linkedApps[0] ? (
            <Link
              href={`/applications/${linkedApps[0].id}/workspace`}
              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-strong"
            >
              <span className="truncate">{t.appOverview.viewApplicationBtn}</span>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setOtpOpen(true)}
              className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-xl bg-brand px-3 text-sm font-semibold text-white hover:bg-brand-strong"
            >
              <span className="truncate">{t.otpConsent.title}</span>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>
          )}
        </div>
      </div>

      <MobileOtpConsentSheet
        open={otpOpen}
        onClose={() => setOtpOpen(false)}
        leadId={lead.id}
        phone={lead.phone}
        onComplete={() => setOtpOpen(false)}
      />

      <BottomSheet
        open={editTypeOpen}
        onClose={() => setEditTypeOpen(false)}
        title="Update Lead Type"
        subtitle="Changes are recorded in activity & lead type history"
      >
        <div className="space-y-4">
          <ChipGroup<LeadTemperature>
            name="editLeadType"
            legend="Select Lead Type"
            columns={3}
            value={draftType}
            onChange={setDraftType}
            options={[
              { value: "hot", label: t.applications.hot },
              { value: "warm", label: t.applications.warm },
              { value: "cold", label: t.applications.cold },
            ]}
          />
          <p className="rounded-xl border border-border bg-surface-subtle/60 px-3 py-2 text-xs text-ink-muted">
            {draftType === "hot"
              ? "Hot: Ready to proceed within ~7 days with documents"
              : draftType === "warm"
                ? "Warm: Interested, needs time/docs"
                : "Cold: Early enquiry"}
          </p>
          <div>
            <label htmlFor="edit-lead-type-note" className="mb-1 block text-xs font-semibold text-ink">
              Reason (Optional)
            </label>
            <input
              id="edit-lead-type-note"
              type="text"
              value={editTypeNote}
              onChange={(e) => setEditTypeNote(e.target.value)}
              placeholder="e.g. Customer arranged registry papers"
              className="min-h-[46px] w-full rounded-xl border border-border-strong bg-surface px-3 text-base text-ink"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              updateLeadType(lead.id, draftType, editTypeNote);
              setEditTypeOpen(false);
            }}
            className="min-h-[48px] w-full rounded-xl bg-brand px-4 text-sm font-bold text-white"
          >
            {t.common.save}
          </button>
        </div>
      </BottomSheet>
    </div>
  );
}
