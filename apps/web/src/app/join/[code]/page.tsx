import { JoinRoomClient } from '@/components/room/JoinRoomClient';

export default async function JoinCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  return <JoinRoomClient initialRoomCode={code} />;
}
