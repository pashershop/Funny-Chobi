import { NextResponse } from 'next/server';
import { getEnvironmentStatus } from '@/lib/site';

export async function GET(request: Request) {
  const status = getEnvironmentStatus(request);
  return NextResponse.json({
    ok: status.databaseConnected,
    service: 'funny-chobi',
    ...status,
  });
}
