import { NextResponse } from 'next/server';
import { clearSessionCookie, requireAdminWithCsrf } from '@/lib/auth';
import { getDb } from '@/lib/db';

export async function POST(request: Request) {
  const auth = await requireAdminWithCsrf(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE id = ?').run(auth.session.sessionId);

  const response = NextResponse.json({ authenticated: false });
  clearSessionCookie(response, request);
  return response;
}
