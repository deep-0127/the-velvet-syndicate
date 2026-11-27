import os from 'node:os';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

function isPrivateLanIp(ip: string): boolean {
  return (
    ip.startsWith('192.168.') ||
    ip.startsWith('10.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)
  );
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const port = url.port || '3000';
  const interfaces = os.networkInterfaces();

  const candidates: Array<{ name: string; address: string; priority: number }> = [];

  for (const [name, list] of Object.entries(interfaces)) {
    if (!list) continue;
    for (const iface of list) {
      if (iface.family !== 'IPv4' || iface.internal) continue;
      let priority = 3;
      if (name === 'en0' && isPrivateLanIp(iface.address)) priority = 0;
      else if (isPrivateLanIp(iface.address)) priority = 1;
      else if (name.startsWith('en')) priority = 2;
      candidates.push({ name, address: iface.address, priority });
    }
  }

  candidates.sort((a, b) => a.priority - b.priority);
  const best = candidates[0];

  if (!best) {
    return NextResponse.json({ origin: null });
  }

  return NextResponse.json({
    origin: `http://${best.address}:${port}`,
    ip: best.address,
    interface: best.name,
  });
}
