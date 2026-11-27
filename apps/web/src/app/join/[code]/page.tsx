'use client';

import { use } from 'react';
import { JoinRoomForm } from '@/components/JoinRoomForm';

export default function JoinWithCodePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = use(params);
  return <JoinRoomForm initialCode={code} />;
}
