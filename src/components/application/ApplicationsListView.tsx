"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useDeferredValue, useEffect, useState } from "react";
import { motion } from "motion/react";
import {
  ArrowUpDown,
  Building2,
  ChevronRight,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { AppHeader } from "@/components/layout/AppHeader";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { StatusChip, TemperatureBadge } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { formatInr } from "@/lib/formatters";
import { cn } from "@/lib/cn";

type FilterTab = "all" | "new" | "pd_sanction" | "rejected";
type SortMode = "recent" | "amount_desc" | "tat_desc";

export function ApplicationsListView() {
  const { t } = useTranslation();
  const { applications } = useLosStore();
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);
  const [sortOpen, setSortOpen] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("recent");

  const filterParam = searchParams.get("filter");
  useEffect(() => {
    if (filterParam === "new") setActiveTab("new");
    else if (filterParam === "pd") setActiveTab("pd_sanction");
    else if (filterParam === "rejected") setActiveTab("rejected");
    else if (filterParam === "all") setActiveTab("all");
  }, [filterParam]);

  const filtered = applications
    .filter((app) => {
      if (activeTab === "new") {
        return app.stage === "enquiry" || app.stage === "eligibility_check";
      }
      if (activeTab === "pd_sanction") {
        return (
          app.stage === "pd" ||
          app.stage === "recommendation" ||
          app.stage === "sanction" ||
          app.stage === "post_sanction"
        );
      }
      if (activeTab === "rejected") {
        return false;
      }
      return true;
    })
    .filter((app) => {
      const q = deferredSearch.trim().toLowerCase();
      if (!q) return true;
      return (
        app.applicantName.toLowerCase().includes(q) ||
        app.appNo.toLowerCase().includes(q) ||
        app.product.toLowerCase().includes(q)
      );
    })
    .toSorted((a, b) => {
      if (sortMode === "amount_desc") return b.requestedAmount - a.requestedAmount;
      if (sortMode === "tat_desc") return b.tatHours - a.tatHours;
      return 0;
    });

  const tabs: { id: FilterTab; label: string; count: number }[] = [
    { id: "all", label: t.applications.tabAll, count: applications.length },
    {
      id: "new",
      label: t.applications.tabNew,
      count: applications.filter(
        (a) => a.stage === "enquiry" || a.stage === "eligibility_check"
      ).length,
    },
    {
      id: "pd_sanction",
      label: t.applications.tabPdSanction,
      count: applications.filter(
        (a) =>
          a.stage === "pd" ||
          a.stage === "recommendation" ||
          a.stage === "sanction" ||
          a.stage === "post_sanction"
      ).length,
    },
    { id: "rejected", label: t.applications.tabRejected, count: 0 },
  ];

  return (
    <div className="relative flex min-h-full flex-col bg-canvas">
      <AppHeader backHref="/" title={t.applications.title} />

      {/* Search + Filter Strip */}
      <div className="border-b border-border bg-surface px-3.5 pt-3 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-3 left-3 h-4 w-4 text-ink-subtle" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.applications.searchPlaceholder}
              aria-label={t.common.search}
              className="min-h-[42px] w-full rounded-xl border border-border bg-surface-subtle pr-3 pl-9 text-sm text-ink placeholder:text-ink-subtle focus:border-brand focus:bg-surface"
            />
          </div>
          <button
            type="button"
            onClick={() => setSortOpen(true)}
            className="inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl bg-brand px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-strong"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            <span>{t.common.sortBy}</span>
          </button>
        </div>

        {/* Scrollable Status Chips with Motion layoutId */}
        <div className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition-colors",
                  active ? "text-brand" : "text-ink-muted hover:bg-surface-subtle hover:text-ink"
                )}
              >
                {active ? (
                  <motion.span
                    layoutId="apps-tab-underline"
                    transition={{ type: "spring", stiffness: 450, damping: 35 }}
                    className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-brand"
                  />
                ) : null}
                <span>
                  {tab.label}{" "}
                  <span className="ml-1 rounded-full bg-surface-subtle px-1.5 py-0.5 text-[10px] text-ink tabular-nums">
                    {tab.count}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Application Cards */}
      <div className="flex-1 space-y-3 px-3.5 py-3.5 pb-20">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-8 text-center">
            <p className="text-sm font-semibold text-ink">{t.common.noData}</p>
          </div>
        ) : (
          filtered.map((app) => {
            const topScore = app.bureaus[0]?.score;
            const tempLabel =
              app.nature === "hot"
                ? t.applications.hot
                : app.nature === "warm"
                  ? t.applications.warm
                  : t.applications.cold;

            return (
              <Link
                key={app.id}
                href={`/applications/${app.id}`}
                className="block rounded-2xl border border-border bg-surface p-4 shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:border-brand/40 active:scale-[0.99]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h2 className="truncate text-base font-bold text-ink">
                        {app.applicantName}
                      </h2>
                      <TemperatureBadge nature={app.nature} label={tempLabel} />
                    </div>
                    <p className="mt-0.5 flex items-center gap-1 text-xs text-ink-muted">
                      <Building2 className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
                      <span>{app.branch}</span>
                    </p>
                  </div>
                  <StatusChip
                    variant={
                      app.stage === "sanction" || app.stage === "disbursed"
                        ? "success"
                        : "brand"
                    }
                    label={t.stages[app.stage]}
                  />
                </div>

                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="text-lg font-bold text-ink tabular-nums">
                    {formatInr(app.requestedAmount, true)}
                  </span>
                  {app.pmayEligible ? (
                    <span className="rounded-full bg-success-tint px-2 py-0.5 text-[10px] font-semibold text-success">
                      PMAY-U 2.0
                    </span>
                  ) : null}
                </div>

                <p className="mt-1 text-xs font-medium text-ink">
                  {app.product} · <span className="text-ink-muted">{app.scheme}</span>
                </p>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                  <span className="inline-flex items-center gap-1 font-medium text-success">
                    {topScore ? (
                      <>
                        <ShieldCheck className="h-3.5 w-3.5" />
                        CIBIL {topScore}
                      </>
                    ) : (
                      <>
                        <UserCheck className="h-3.5 w-3.5" />
                        {t.applications.eligibilityQuickCibil}
                      </>
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-brand tabular-nums">
                    {app.appNo}
                    <ChevronRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            );
          })
        )}
      </div>

      {/* Sticky Add Lead CTA */}
      <div className="sticky bottom-0 z-20 border-t border-border bg-surface/95 px-3.5 py-2.5 backdrop-blur-xs">
        <Link
          href="/leads/new"
          className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-strong"
        >
          <Plus className="h-4.5 w-4.5" />
          {t.dashboard.addLeadCta}
        </Link>
      </div>

      <BottomSheet open={sortOpen} onClose={() => setSortOpen(false)} title={t.common.sortBy}>
        <div className="space-y-2">
          {(
            [
              { id: "recent", label: t.applications.sortNewest },
              { id: "amount_desc", label: t.applications.sortAmountHigh },
              { id: "tat_desc", label: t.applications.sortTatHigh },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setSortMode(opt.id);
                setSortOpen(false);
              }}
              className={cn(
                "flex min-h-[46px] w-full items-center justify-between rounded-xl border px-4 text-sm font-semibold",
                sortMode === opt.id
                  ? "border-brand bg-brand-tint text-brand"
                  : "border-border bg-surface text-ink"
              )}
            >
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </BottomSheet>
    </div>
  );
}
