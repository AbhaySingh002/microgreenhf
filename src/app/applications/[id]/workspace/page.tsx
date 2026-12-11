import { Suspense } from "react";
import { EligibilityWorkspaceView } from "@/components/workspace/EligibilityWorkspaceView";

export default async function ApplicationWorkspacePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="p-6 text-sm text-ink-muted">Loading…</div>}>
      <EligibilityWorkspaceView appId={id} />
    </Suspense>
  );
}
