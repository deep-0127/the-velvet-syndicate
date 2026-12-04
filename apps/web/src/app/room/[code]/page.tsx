import { redirect } from 'next/navigation';

export default async function RoomCodeRedirectPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  redirect(`/join/${encodeURIComponent(code)}`);
}
