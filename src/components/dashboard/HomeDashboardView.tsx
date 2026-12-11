"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  FileCheck2,
  Plus,
  RefreshCw,
  Users,
  WifiOff,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { QuickMenuDrawer } from "@/components/layout/QuickMenuDrawer";
import { StatusBucketBreakdown } from "@/components/dashboard/StatusBucketBreakdown";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { formatInrCompact } from "@/lib/formatters";
import { getNextActionRoute, getTaskHubSummary } from "@/lib/stageMachine";

const PerformanceBarChart = dynamic(
  () =>
    import("@/components/dashboard/PerformanceBarChart").then(
      (m) => m.PerformanceBarChart
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-56 animate-pulse rounded-2xl border border-border bg-surface p-4" />
    ),
  }
);

export function HomeDashboardView() {
  const { locale, t } = useTranslation();
  const {
    leads,
    applications,
    getLeadById,
    activeRole,
    setActiveRole,
    currentOfficer,
    offlineQueue,
    isOffline,
    flushOfflineQueue,
  } = useLosStore();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showCharts, setShowCharts] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2800);
  };

  const activeFilesCount = applications.filter((a) => a.stage !== "disbursed").length;
  const approvedCount = applications.filter((a) =>
    ["sanction", "post_sanction", "disbursement_maker", "disbursement_checker", "disbursed"].includes(
      a.stage
    )
  ).length;
  const needsAttentionCount = applications.filter((a) => {
    const { completedSteps } = getTaskHubSummary(a, getLeadById(a.leadId));
    return completedSteps < 4 && a.stage !== "disbursed";
  }).length;

  const summaryCards = [
    {
      label: t.dashboard.summaryLeads,
      count: leads.length,
      icon: Users,
      tone: "bg-brand-tint text-brand",
      href: leads[0] ? `/leads/${leads[0].id}` : "/applications",
    },
    {
      label: t.dashboard.summaryActive,
      count: activeFilesCount,
      icon: ClipboardList,
      tone: "bg-brand-tint text-brand",
      href: "/applications",
    },
    {
      label: t.dashboard.summaryApproved,
      count: approvedCount,
      icon: FileCheck2,
      tone: "bg-success-tint text-success",
      href: "/applications",
    },
    {
      label: t.dashboard.summaryAttention,
      count: needsAttentionCount,
      icon: AlertCircle,
      tone: "bg-warning-tint text-warning",
      href: "/applications",
    },
  ];

  const recentActivities = leads
    .flatMap((lead) =>
      lead.activities.map((a) => ({
        ...a,
        customerName: lead.customerName,
        leadId: lead.id,
      }))
    )
    .slice(0, 4);

  return (
    <div className="relative flex min-h-full flex-col bg-canvas">
      <AppHeader onOpenDrawer={() => setDrawerOpen(true)} />
      <QuickMenuDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onActionToast={showToast}
      />

      {toastMsg ? (
        <div
          role="status"
          className="mx-3 mt-2 rounded-xl border border-brand/25 bg-brand-tint px-3 py-2 text-xs font-semibold text-brand"
        >
          {toastMsg}
        </div>
      ) : null}

      <div className="flex-1 space-y-4 px-3.5 pt-3.5 pb-24">
        {/* Clean Greeting Banner + Primary CTA */}
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-2xl bg-gradient-to-br from-[#0F3D8A] to-[#1D4ED8] p-4 text-white shadow-sm"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-medium text-blue-100">
                {currentOfficer.roleTitle} ({currentOfficer.id})
              </p>
              <h1 className="mt-0.5 text-lg leading-tight font-bold">
                {currentOfficer.name}
              </h1>
              <p className="mt-1 text-xs text-blue-100">{t.dashboard.heroSub}</p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setActiveRole(activeRole === "bm" ? "sales_officer" : "bm")
                }
                className="shrink-0 rounded-xl border border-white/25 bg-white/15 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-white/25"
              >
                {activeRole === "bm" ? "BM View · Switch" : "SO View · Switch"}
              </button>
              <Link
                href="/login"
                className="text-[11px] font-medium text-blue-100 hover:underline"
              >
                {t.common.viewProfile}
              </Link>
            </div>
          </div>

          <Link
            href="/leads/new"
            className="mt-3.5 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-bold text-brand shadow-xs transition-transform active:scale-[0.985]"
          >
            <Plus className="h-5 w-5" />
            <span>{t.dashboard.addLeadCta}</span>
          </Link>
        </motion.section>

        {/* Compact 4-Tile Summary */}
        <section className="grid grid-cols-2 gap-2.5">
          {summaryCards.map((card) => {
            const Icon = card.icon;
            return (
              <Link
                key={card.label}
                href={card.href}
                className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 shadow-xs transition-transform hover:-translate-y-0.5 active:scale-[0.985]"
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <span className="block text-xl font-bold leading-none text-ink tabular-nums">
                    {card.count}
                  </span>
                  <span className="mt-1 block truncate text-[11px] font-medium text-ink-muted">
                    {card.label}
                  </span>
                </div>
              </Link>
            );
          })}
        </section>

        {/* Action-First Customer Cards */}
        <section className="space-y-2.5">
          {offlineQueue.length > 0 ? (
            <div className="space-y-2">
              {offlineQueue.map((item) => (
                <div
                  key={item.queueId}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-warning-tint px-3.5 py-3 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <WifiOff className="h-4.5 w-4.5 shrink-0 text-warning" />
                    <div className="min-w-0">
                      <p className="truncate font-bold text-ink">{item.customerName}</p>
                      <p className="truncate text-[11px] text-warning">
                        Saved, will sync · Assigned to {item.assignedName} ({item.queuedAt})
                      </p>
                    </div>
                  </div>
                  {!isOffline ? (
                    <button
                      type="button"
                      onClick={() => flushOfflineQueue()}
                      className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-warning px-2.5 text-[11px] font-bold text-white"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Sync</span>
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : null}

          {leads
            .filter((l) => l.assignedByBm && (!l.phoneVerified || !l.address))
            .slice(0, 2)
            .map((bmLead) => {
              const linked = applications.find((a) => a.leadId === bmLead.id);
              const missingBits = [
                !bmLead.consents.ckycDigiLocker ? "KYC" : "",
                !bmLead.address ? "address" : "",
                "field visit",
              ]
                .filter(Boolean)
                .join(", ");
              return (
                <Link
                  key={bmLead.id}
                  href={linked ? `/applications/${linked.id}/workspace` : `/leads/${bmLead.id}`}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-brand/35 bg-brand-tint/45 p-3.5 text-xs shadow-xs hover:bg-brand-tint/65"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold text-brand-strong">
                      New lead assigned · {bmLead.customerName}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                      Complete {missingBits} · {bmLead.assignedToOfficerName ?? "Assigned"}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-brand" />
                </Link>
              );
            })}

          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink">{t.dashboard.actionTodayTitle}</h2>
              <p className="text-[11px] text-ink-muted">{t.dashboard.actionTodaySub}</p>
            </div>
            <Link
              href="/applications"
              className="shrink-0 text-xs font-semibold text-brand hover:underline"
            >
              {t.dashboard.viewAllFiles}
            </Link>
          </div>

          {applications.slice(0, 4).map((app) => {
            const lead = getLeadById(app.leadId);
            const hub = getTaskHubSummary(app, lead);
            const nextAction = getNextActionRoute(app);
            const ctaText =
              nextAction.actionKind === "start"
                ? t.dashboard.ctaStart
                : nextAction.actionKind === "tasks"
                  ? t.dashboard.ctaTasks
                  : nextAction.actionKind === "kfs"
                    ? t.dashboard.ctaKfs
                    : nextAction.actionKind === "signing"
                      ? t.dashboard.ctaSigning
                      : nextAction.actionKind === "payout"
                        ? t.dashboard.ctaPayout
                        : t.dashboard.ctaDone;

            return (
              <div
                key={app.id}
                className="rounded-2xl border border-border bg-surface p-3.5 shadow-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link
                      href={`/applications/${app.id}`}
                      className="block truncate text-sm font-bold text-ink hover:text-brand"
                    >
                      {app.applicantName}
                    </Link>
                    <p className="mt-0.5 text-xs text-ink-muted tabular-nums">
                      {formatInrCompact(app.requestedAmount, locale)} · {app.product}
                    </p>
                  </div>
                  <StatusChip
                    variant={
                      app.stage === "disbursed" || app.stage === "sanction"
                        ? "success"
                        : "brand"
                    }
                    label={t.stages[app.stage]}
                  />
                </div>

                {/* Progress dots (4 tasks) */}
                <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-ink-muted">
                  <span className="inline-flex items-center gap-1 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                    {hub.completedSteps}/4 {t.workspace.doneBadge}
                  </span>
                  <span className="font-mono text-[11px] text-ink-subtle">#{app.shortNo}</span>
                </div>

                <div className="mt-2.5 grid grid-cols-5 gap-2">
                  <Link
                    href={`/applications/${app.id}`}
                    className="col-span-2 flex min-h-[42px] items-center justify-center rounded-xl border border-border bg-surface-subtle px-2 text-xs font-semibold text-ink hover:bg-slate-200"
                  >
                    #{app.shortNo}
                  </Link>
                  <Link
                    href={nextAction.href}
                    className="col-span-3 flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-strong"
                  >
                    <span className="truncate">{ctaText}</span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                </div>
              </div>
            );
          })}
        </section>

        {/* Expandable Branch Analytics & Charts for Board Members */}
        <section>
          <button
            type="button"
            onClick={() => setShowCharts((prev) => !prev)}
            className="flex min-h-[46px] w-full items-center justify-between rounded-2xl border border-border bg-surface px-4 text-xs font-bold text-ink shadow-xs hover:bg-surface-subtle"
          >
            <span className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-brand" />
              <span>
                {showCharts ? t.dashboard.hideChartsBtn : t.dashboard.showChartsBtn}
              </span>
            </span>
            {showCharts ? (
              <ChevronUp className="h-4 w-4 text-ink-muted" />
            ) : (
              <ChevronDown className="h-4 w-4 text-ink-muted" />
            )}
          </button>

          <AnimatePresence>
            {showCharts ? (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="mt-3 space-y-3.5"
              >
                <StatusBucketBreakdown applications={applications} />
                <PerformanceBarChart />

                <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
                  <h3 className="mb-2.5 text-sm font-bold text-ink">
                    {t.dashboard.recentActivity}
                  </h3>
                  <div className="divide-y divide-border">
                    {recentActivities.map((act) => (
                      <Link
                        key={act.id}
                        href={`/leads/${act.leadId}`}
                        className="flex items-center justify-between gap-2 py-2.5 text-xs hover:bg-surface-subtle/50"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{act.customerName}</p>
                          <p className="truncate text-[11px] text-ink-muted">{act.title}</p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1 text-[11px] text-ink-subtle">
                          <span>{act.timestamp}</span>
                          <ChevronRight className="h-3.5 w-3.5" />
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </section>
      </div>

      {/* Sticky Add Customer CTA */}
      <div className="sticky bottom-0 z-20 border-t border-border bg-surface/95 px-3.5 py-2.5 backdrop-blur-xs">
        <Link
          href="/leads/new"
          className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white shadow-sm transition-all hover:bg-brand-strong active:scale-[0.985]"
        >
          <Plus className="h-5 w-5" />
          <span>{t.dashboard.addLeadCta}</span>
        </Link>
      </div>
    </div>
  );
}
