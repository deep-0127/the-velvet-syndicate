import { JoinRoomForm } from '@/components/JoinRoomForm';

export default async function JoinCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <JoinRoomForm initialCode={code} />;
}
