import { DisbursementView } from "@/components/sanction/DisbursementView";

export default async function DisbursementPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <DisbursementView appId={id} />;
}
