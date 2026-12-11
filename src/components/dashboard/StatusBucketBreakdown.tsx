"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useTranslation } from "@/i18n/LocaleProvider";
import type { Application } from "@/types/los";

type BucketSlice = {
  id: string;
  label: string;
  count: number;
  color: string;
  dotClass: string;
  href: string;
};

/** Accessible pipeline bucket breakdown combining an animated SVG ring with explicit stacked bars & counts. */
export function StatusBucketBreakdown({ applications }: { applications: Application[] }) {
  const { t } = useTranslation();

  const eligibilityCount = applications.filter(
    (a) => a.stage === "enquiry" || a.stage === "eligibility_check"
  ).length;
  const ddeReviewCount = applications.filter(
    (a) => a.stage === "dde" || a.stage === "review"
  ).length;
  const pdCount = applications.filter((a) => a.stage === "pd").length;
  const sanctionCount = applications.filter(
    (a) => a.stage === "recommendation" || a.stage === "sanction" || a.stage === "post_sanction"
  ).length;
  const disbursedCount = applications.filter(
    (a) =>
      a.stage === "disbursement_maker" ||
      a.stage === "disbursement_checker" ||
      a.stage === "disbursed"
  ).length;

  // Baseline branch portfolio figures blended with live application state
  const slices: BucketSlice[] = [
    {
      id: "new",
      label: t.applications.tabNew,
      count: 117 + eligibilityCount,
      color: "#1D4ED8",
      dotClass: "bg-brand-strong",
      href: "/applications?filter=new",
    },
    {
      id: "dde",
      label: t.stages.dde,
      count: 13 + ddeReviewCount,
      color: "#0F3D8A",
      dotClass: "bg-brand",
      href: "/applications?filter=all",
    },
    {
      id: "pd",
      label: t.stages.pd,
      count: 6 + pdCount,
      color: "#D97706",
      dotClass: "bg-amber-600",
      href: "/applications?filter=pd",
    },
    {
      id: "sanction",
      label: t.stages.sanction,
      count: 8 + sanctionCount,
      color: "#047857",
      dotClass: "bg-success",
      href: "/applications?filter=pd",
    },
    {
      id: "disbursed",
      label: t.stages.disbursed,
      count: 52 + disbursedCount,
      color: "#0F172A",
      dotClass: "bg-slate-900",
      href: "/applications?filter=all",
    },
  ];

  const total = slices.reduce((sum, s) => sum + s.count, 0);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-bold text-ink">{t.dashboard.applicationSummary}</h2>
          <p className="text-[11px] text-ink-muted">{t.dashboard.bucketBreakdown}</p>
        </div>
        <span className="rounded-full bg-surface-subtle px-2.5 py-1 text-xs font-semibold text-ink tabular-nums">
          {t.dashboard.total}: {total}
        </span>
      </div>

      <div className="flex items-center gap-4">
        {/* Donut SVG Ring */}
        <div className="relative h-24 w-24 shrink-0">
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
            <circle
              cx="50"
              cy="50"
              r={radius}
              fill="none"
              stroke="#E2E8F0"
              strokeWidth="13"
            />
            {slices.map((slice) => {
              const segLen = (slice.count / total) * circumference;
              const dashArray = `${segLen} ${circumference - segLen}`;
              const dashOffset = -cumulativeOffset;
              cumulativeOffset += segLen;
              return (
                <motion.circle
                  key={slice.id}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={slice.color}
                  strokeWidth="13"
                  strokeDasharray={dashArray}
                  strokeDashoffset={dashOffset}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.4 }}
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-ink-subtle">
              {t.dashboard.total}
            </span>
            <span className="text-base font-bold text-ink tabular-nums">{total}</span>
          </div>
        </div>

        {/* Accessible Text + Stacked Proportion Legend */}
        <div className="min-w-0 flex-1 space-y-1.5">
          {slices.map((slice) => {
            const pct = Math.round((slice.count / total) * 100);
            return (
              <Link
                key={slice.id}
                href={slice.href}
                className="flex items-center justify-between gap-2 rounded-lg px-1.5 py-0.5 text-xs transition-colors hover:bg-surface-subtle"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${slice.dotClass}`} />
                  <span className="truncate font-medium text-ink">{slice.label}</span>
                </span>
                <span className="shrink-0 font-semibold text-ink tabular-nums">
                  {slice.count} <span className="text-[11px] font-normal text-ink-subtle">({pct}%)</span>
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Horizontal Accessible Proportion Bar */}
      <div
        className="mt-3.5 flex h-2.5 w-full overflow-hidden rounded-full bg-surface-subtle"
        role="img"
        aria-label={slices.map((s) => `${s.label}: ${s.count}`).join(", ")}
      >
        {slices.map((slice) => (
          <div
            key={slice.id}
            style={{
              width: `${(slice.count / total) * 100}%`,
              backgroundColor: slice.color,
            }}
          />
        ))}
      </div>
    </section>
  );
}
