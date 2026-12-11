import { RemoteConsentJourneyView } from "@/components/consent/RemoteConsentJourneyView";

export default async function RemoteConsentPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  return <RemoteConsentJourneyView token={decodeURIComponent(token)} />;
}
