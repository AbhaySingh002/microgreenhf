import { RbiKfsSanctionView } from "@/components/sanction/RbiKfsSanctionView";

export default async function KfsSanctionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RbiKfsSanctionView appId={id} />;
}
