import { NextResponse } from 'next/server';
import {
  attachSessionCookie,
  createAdminSession,
  getAdminCount,
} from '@/lib/auth';
import { getDb } from '@/lib/db';
import {
  constantTimeEqual,
  hashPassword,
  verifyOriginMatchesHost,
} from '@/lib/security';
import { isValidEmail, sanitizeText } from '@/lib/validation';

export async function POST(request: Request) {
  if (!verifyOriginMatchesHost(request)) {
    return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
  }

  const existingCount = await getAdminCount();
  if (existingCount > 0) {
    return NextResponse.json(
      { error: 'Admin account is already initialized. Registration is closed.' },
      { status: 403 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid request payload.' }, { status: 400 });
  }

  const configuredSecret = (process.env.ADMIN_SETUP_SECRET || '').trim();
  if (configuredSecret) {
    const providedSecret = sanitizeText(body.setupSecret, 256);
    if (!providedSecret || !constantTimeEqual(providedSecret, configuredSecret)) {
      return NextResponse.json(
        { error: 'Invalid setup secret. Check ADMIN_SETUP_SECRET.' },
        { status: 403 }
      );
    }
  }

  const email = sanitizeText(body.email, 254).toLowerCase();
  const name = sanitizeText(body.name, 80) || 'Gallery Owner';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!isValidEmail(email)) {
    return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  }
  if (password.length < 10 || password.length > 128) {
    return NextResponse.json(
      { error: 'Password must be between 10 and 128 characters.' },
      { status: 400 }
    );
  }

  const { hash, salt } = await hashPassword(password);
  const db = getDb();

  // Atomic check-and-insert inside a transaction to prevent race conditions
  try {
    db.exec('BEGIN IMMEDIATE');
    const countRow = db.prepare('SELECT COUNT(*) as count FROM admins').get() as
      | { count: number }
      | undefined;
    if (Number(countRow?.count ?? 0) > 0) {
      db.exec('ROLLBACK');
      return NextResponse.json(
        { error: 'Admin account is already initialized.' },
        { status: 403 }
      );
    }

    const result = db
      .prepare(
        `INSERT INTO admins (email, name, password_hash, password_salt, role)
         VALUES (?, ?, ?, ?, 'owner')`
      )
      .run(email, name, hash, salt);

    db.exec('COMMIT');

    const adminId = Number(result.lastInsertRowid);
    const { rawToken, csrfToken } = await createAdminSession(adminId, request);

    const response = NextResponse.json(
      {
        authenticated: true,
        admin: {
          id: adminId,
          email,
          name,
          role: 'owner',
          created_at: new Date().toISOString(),
        },
        csrfToken,
      },
      { status: 201 }
    );
    attachSessionCookie(response, request, rawToken);
    return response;
  } catch {
    try {
      db.exec('ROLLBACK');
    } catch {
      // ignore rollback error
    }
    return NextResponse.json(
      { error: 'Failed to initialize admin account.' },
      { status: 500 }
    );
  }
}
