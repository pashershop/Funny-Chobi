import { NextResponse } from 'next/server';
import { getAdminCount, getAuthenticatedSessionFromRequest } from '@/lib/auth';
import { getEnvironmentStatus } from '@/lib/site';

export async function GET(request: Request) {
  const adminCount = await getAdminCount();
  const initialized = adminCount > 0;
  const requiresSetupSecret = Boolean((process.env.ADMIN_SETUP_SECRET || '').trim());
  const session = await getAuthenticatedSessionFromRequest(request);
  const envStatus = getEnvironmentStatus(request);

  if (!session) {
    return NextResponse.json({
      initialized,
      requiresSetupSecret,
      authenticated: false,
      admin: null,
      csrfToken: null,
      envStatus,
    });
  }

  return NextResponse.json({
    initialized,
    requiresSetupSecret,
    authenticated: true,
    admin: session.admin,
    csrfToken: session.csrfToken,
    envStatus,
  });
}
