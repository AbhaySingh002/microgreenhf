import { ApplicationOverviewView } from "@/components/application/ApplicationOverviewView";

export default async function ApplicationOverviewPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ApplicationOverviewView appId={id} />;
}
