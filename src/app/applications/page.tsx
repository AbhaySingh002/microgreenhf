import { Suspense } from "react";
import { ApplicationsListView } from "@/components/application/ApplicationsListView";

export default function ApplicationsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-ink-muted">Loading…</div>}>
      <ApplicationsListView />
    </Suspense>
  );
}
