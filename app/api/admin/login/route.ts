import { NextResponse } from 'next/server';
import {
  attachSessionCookie,
  checkLoginRateLimit,
  clearLoginFailures,
  createAdminSession,
  getClientIpHash,
  recordLoginFailure,
} from '@/lib/auth';
import { getDb } from '@/lib/db';
import { verifyOriginMatchesHost, verifyPassword } from '@/lib/security';
import { isValidEmail, sanitizeText } from '@/lib/validation';

export async function POST(request: Request) {
  if (!verifyOriginMatchesHost(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const ipHash = await getClientIpHash(request);
  const rateCheck = await checkLoginRateLimit(ipHash);
  if (!rateCheck.allowed) {
    return NextResponse.json(
      { error: 'Too many login attempts. Please try again later.' },
      {
        status: 429,
        headers: { 'Retry-After': String(rateCheck.retryAfterSeconds ?? 900) },
      }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid login payload.' }, { status: 400 });
  }

  const email = sanitizeText(body.email, 254).toLowerCase();
  const password = typeof body.password === 'string' ? body.password : '';

  if (!isValidEmail(email) || !password || password.length > 128) {
    await recordLoginFailure(ipHash);
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const db = getDb();
  const admin = db
    .prepare(
      'SELECT id, email, name, password_hash, password_salt, role, created_at FROM admins WHERE email = ? LIMIT 1'
    )
    .get(email) as
    | {
        id: number;
        email: string;
        name: string;
        password_hash: string;
        password_salt: string;
        role: string;
        created_at: string;
      }
    | undefined;

  if (!admin) {
    await recordLoginFailure(ipHash);
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const passwordValid = await verifyPassword(
    password,
    admin.password_hash,
    admin.password_salt
  );
  if (!passwordValid) {
    await recordLoginFailure(ipHash);
    return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  await clearLoginFailures(ipHash);
  const { rawToken, csrfToken } = await createAdminSession(admin.id, request);

  const response = NextResponse.json({
    authenticated: true,
    admin: {
      id: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
      created_at: admin.created_at,
    },
    csrfToken,
  });
  attachSessionCookie(response, request, rawToken);
  return response;
}
