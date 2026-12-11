"use client";

import { motion } from "motion/react";
import { TrendingUp } from "lucide-react";
import { useTranslation } from "@/i18n/LocaleProvider";

type MetricSeries = {
  key: "created" | "login" | "sanction" | "disbursal";
  label: string;
  color: string;
  dotClass: string;
  prev: number;
  curr: number;
};

/** Grouped SVG bar chart comparing Nov-2026 vs Dec-2026 funnel conversion with accessible figures. */
export function PerformanceBarChart() {
  const { t } = useTranslation();

  const series: MetricSeries[] = [
    { key: "created", label: t.dashboard.legendCreated, color: "#1D4ED8", dotClass: "bg-brand-strong", prev: 36, curr: 38 },
    { key: "login", label: t.dashboard.legendLogin, color: "#047857", dotClass: "bg-success", prev: 33, curr: 35 },
    { key: "sanction", label: t.dashboard.legendSanction, color: "#D97706", dotClass: "bg-amber-600", prev: 12, curr: 18 },
    { key: "disbursal", label: t.dashboard.legendDisbursal, color: "#0F172A", dotClass: "bg-slate-900", prev: 8, curr: 14 },
  ];

  const maxVal = 40;

  return (
    <section className="rounded-2xl border border-border bg-surface p-4 shadow-xs">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-ink">{t.dashboard.performanceInsights}</h2>
        <span className="inline-flex items-center gap-1 rounded-full bg-success-tint px-2 py-0.5 text-[11px] font-semibold text-success">
          <TrendingUp className="h-3 w-3" />
          +50% Sanction MoM
        </span>
      </div>

      {/* Legend */}
      <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-ink-muted">
        {series.map((s) => (
          <span key={s.key} className="inline-flex items-center gap-1.5">
            <span className={`h-2.5 w-2.5 rounded-xs ${s.dotClass}`} />
            {s.label}
          </span>
        ))}
      </div>

      {/* Grouped Bars */}
      <div className="grid grid-cols-2 gap-4 rounded-xl border border-border bg-canvas/70 p-3">
        {[
          { period: "Nov 2026", field: "prev" as const },
          { period: "Dec 2026", field: "curr" as const },
        ].map((col) => (
          <div key={col.period}>
            <div className="flex h-28 items-end justify-around gap-1.5 border-b border-border-strong pb-1.5">
              {series.map((s) => {
                const value = s[col.field];
                const pct = Math.max(8, Math.round((value / maxVal) * 100));
                return (
                  <div key={s.key} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <span className="text-[10px] font-semibold text-ink tabular-nums">{value}</span>
                    <motion.div
                      initial={{ scaleY: 0 }}
                      animate={{ scaleY: 1 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                      style={{
                        height: `${pct}%`,
                        backgroundColor: s.color,
                        transformOrigin: "bottom",
                      }}
                      className="w-full max-w-[20px] rounded-t-md"
                    />
                  </div>
                );
              })}
            </div>
            <p className="mt-1.5 text-center text-[11px] font-semibold text-ink-muted">
              {col.period}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
