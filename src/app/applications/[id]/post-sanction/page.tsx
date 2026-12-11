import { PostSanctionView } from "@/components/sanction/PostSanctionView";

export default async function PostSanctionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <PostSanctionView appId={id} />;
}
