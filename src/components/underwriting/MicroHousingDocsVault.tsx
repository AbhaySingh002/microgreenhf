"use client";

import { useState } from "react";
import { CheckCircle2, FileText, MapPin, Upload } from "lucide-react";
import { StatusChip } from "@/components/ui/StatusBadge";
import { useLosStore } from "@/data/mockLosStore";
import { useTranslation } from "@/i18n/LocaleProvider";
import { cn } from "@/lib/cn";
import type { Application, DocumentBucket } from "@/types/los";

export function MicroHousingDocsVault({ app }: { app: Application }) {
  const { t } = useTranslation();
  const { updateApplication } = useLosStore();
  const [bucket, setBucket] = useState<DocumentBucket | "all">("all");

  const buckets: { id: DocumentBucket | "all"; label: string }[] = [
    { id: "all", label: t.applications.tabAll },
    { id: "kyc", label: t.underwriting.bucketKyc },
    { id: "continuity", label: t.underwriting.bucketContinuity },
    { id: "surrogate_income", label: t.underwriting.bucketSurrogate },
    { id: "property", label: t.underwriting.bucketProperty },
    { id: "loan_compliance", label: t.underwriting.bucketCompliance },
  ];

  const visibleDocs =
    bucket === "all" ? app.documents : app.documents.filter((d) => d.bucket === bucket);

  const handleUploadDoc = (docId: string) => {
    updateApplication(app.id, (prev) => ({
      ...prev,
      documents: prev.documents.map((doc) =>
        doc.id === docId
          ? {
              ...doc,
              status: "verified",
              fileName: `${doc.id}_geo_verified.pdf`,
              geoTagged: true,
            }
          : doc
      ),
    }));
  };

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-bold text-ink">{t.underwriting.docsVaultTitle}</h2>
        <span className="font-mono text-xs font-bold text-brand tabular-nums">
          {app.documents.filter((d) => d.status !== "pending").length} / {app.documents.length}
        </span>
      </div>

      {/* Bucket Filter Rail */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
        {buckets.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setBucket(b.id)}
            className={cn(
              "min-h-[36px] shrink-0 rounded-xl border px-3 text-xs font-semibold transition-colors",
              bucket === b.id
                ? "border-brand bg-brand text-white"
                : "border-border bg-surface text-ink-muted hover:text-ink"
            )}
          >
            {b.label}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {visibleDocs.map((doc) => {
          const done = doc.status !== "pending";
          return (
            <div
              key={doc.id}
              className="rounded-2xl border border-border bg-surface p-3.5 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      done ? "bg-success-tint text-success" : "bg-surface-subtle text-ink-muted"
                    }`}
                  >
                    {done ? (
                      <CheckCircle2 className="h-4.5 w-4.5" />
                    ) : (
                      <FileText className="h-4.5 w-4.5" />
                    )}
                  </span>
                  <div>
                    <p className="text-xs font-bold text-ink">{doc.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      {doc.required ? (
                        <StatusChip variant="warning" label={t.common.required} />
                      ) : doc.isSurrogate ? (
                        <StatusChip variant="brand" label={t.common.surrogate} />
                      ) : (
                        <StatusChip variant="neutral" label={t.common.optional} />
                      )}
                      {doc.geoTagged ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-success">
                          <MapPin className="h-3 w-3" />
                          GPS
                        </span>
                      ) : null}
                      {doc.source === "digilocker" ? (
                        <StatusChip variant="success" label={t.twoWayConsent.pulledBadge} />
                      ) : null}
                    </div>
                    {doc.fileName ? (
                      <p className="mt-1 font-mono text-[11px] text-ink-muted">{doc.fileName}</p>
                    ) : null}
                  </div>
                </div>

                {done ? (
                  <StatusChip variant="success" label={t.common.verified} />
                ) : (
                  <button
                    type="button"
                    onClick={() => handleUploadDoc(doc.id)}
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-xl bg-brand px-3 text-xs font-semibold text-white hover:bg-brand-strong"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>{t.underwriting.uploadDoc}</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
