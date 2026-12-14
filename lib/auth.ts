import { cookies, headers } from 'next/headers';
import type { NextResponse } from 'next/server';
import { getDb } from './db';
import {
  constantTimeEqual,
  generateRandomHex,
  isHttpsRequest,
  parseCookies,
  sha256Hex,
  verifyOriginMatchesHost,
} from './security';
import type { AdminProfile } from './types';

export const SESSION_COOKIE_NAME = 'fc_admin_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const MAX_LOGIN_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const LOCKOUT_MS = 15 * 60 * 1000;

export interface AuthenticatedSession {
  sessionId: number;
  admin: AdminProfile;
  csrfToken: string;
  expiresAt: string;
}

export async function getClientIpHash(request?: Request): Promise<string> {
  let rawIp = 'unknown';
  if (request) {
    rawIp =
      request.headers.get('cf-connecting-ip') ||
      request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      request.headers.get('x-real-ip') ||
      'unknown';
  } else {
    const hdrs = await headers();
    rawIp =
      hdrs.get('cf-connecting-ip') ||
      hdrs.get('x-forwarded-for')?.split(',')[0].trim() ||
      hdrs.get('x-real-ip') ||
      'unknown';
  }
  return sha256Hex(`ip:${rawIp}`);
}

export async function getAdminCount(): Promise<number> {
  const db = getDb();
  const row = db.prepare('SELECT COUNT(*) as count FROM admins').get() as
    | { count: number }
    | undefined;
  return Number(row?.count ?? 0);
}

export async function getAuthenticatedSessionFromRequest(
  request: Request
): Promise<AuthenticatedSession | null> {
  const parsed = parseCookies(request.headers.get('cookie'));
  const rawToken = parsed[SESSION_COOKIE_NAME];
  if (!rawToken) return null;

  return verifySessionToken(rawToken);
}

export async function getAuthenticatedSessionFromHeaders(): Promise<AuthenticatedSession | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  return verifySessionToken(rawToken);
}

async function verifySessionToken(rawToken: string): Promise<AuthenticatedSession | null> {
  if (!rawToken || rawToken.length < 32) return null;
  const db = getDb();
  const tokenHash = await sha256Hex(rawToken);

  const row = db
    .prepare(
      `SELECT
        s.id as session_id,
        s.csrf_token,
        s.expires_at,
        a.id as admin_id,
        a.email,
        a.name,
        a.role,
        a.created_at
      FROM sessions s
      INNER JOIN admins a ON a.id = s.admin_id
      WHERE s.token_hash = ?
      LIMIT 1`
    )
    .get(tokenHash) as
    | {
        session_id: number;
        csrf_token: string;
        expires_at: string;
        admin_id: number;
        email: string;
        name: string;
        role: string;
        created_at: string;
      }
    | undefined;

  if (!row) return null;

  const expiresMs = Date.parse(row.expires_at);
  if (Number.isNaN(expiresMs) || expiresMs <= Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(row.session_id);
    return null;
  }

  return {
    sessionId: row.session_id,
    csrfToken: row.csrf_token,
    expiresAt: row.expires_at,
    admin: {
      id: row.admin_id,
      email: row.email,
      name: row.name,
      role: row.role,
      created_at: row.created_at,
    },
  };
}

export async function requireAdmin(
  request: Request
): Promise<{ ok: true; session: AuthenticatedSession } | { ok: false; status: number; error: string }> {
  const session = await getAuthenticatedSessionFromRequest(request);
  if (!session) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }
  return { ok: true, session };
}

export async function requireAdminWithCsrf(
  request: Request
): Promise<{ ok: true; session: AuthenticatedSession } | { ok: false; status: number; error: string }> {
  if (!verifyOriginMatchesHost(request)) {
    return { ok: false, status: 403, error: 'Invalid request origin.' };
  }

  const session = await getAuthenticatedSessionFromRequest(request);
  if (!session) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }

  const csrfHeader = request.headers.get('x-csrf-token') ?? '';
  if (!csrfHeader || !constantTimeEqual(csrfHeader, session.csrfToken)) {
    return { ok: false, status: 403, error: 'Invalid or missing CSRF token.' };
  }

  return { ok: true, session };
}

export async function createAdminSession(
  adminId: number,
  request: Request
): Promise<{ rawToken: string; csrfToken: string; expiresAt: string }> {
  const db = getDb();
  const rawToken = generateRandomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const csrfToken = generateRandomHex(24);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  const userAgent = (request.headers.get('user-agent') || '').slice(0, 250);
  const ipHash = await getClientIpHash(request);

  // Clean up expired sessions opportunistically
  db.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')").run();

  db.prepare(
    `INSERT INTO sessions (admin_id, token_hash, csrf_token, user_agent, ip_hash, expires_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(adminId, tokenHash, csrfToken, userAgent, ipHash, expiresAt);

  return { rawToken, csrfToken, expiresAt };
}

export function attachSessionCookie(
  response: NextResponse,
  request: Request,
  rawToken: string
) {
  const https = isHttpsRequest(request);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${SESSION_TTL_SECONDS}`,
  ];
  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  response.headers.append('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(response: NextResponse, request: Request) {
  const https = isHttpsRequest(request);
  const parts = [`${SESSION_COOKIE_NAME}=`, 'Path=/', 'HttpOnly', 'Max-Age=0'];
  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  response.headers.append('Set-Cookie', parts.join('; '));
}

export async function checkLoginRateLimit(
  ipHash: string
): Promise<{ allowed: boolean; retryAfterSeconds?: number }> {
  const db = getDb();
  const row = db
    .prepare('SELECT attempt_count, window_start, locked_until FROM login_attempts WHERE ip_hash = ?')
    .get(ipHash) as
    | { attempt_count: number; window_start: string; locked_until: string | null }
    | undefined;

  if (!row) return { allowed: true };

  if (row.locked_until) {
    const lockedMs = Date.parse(row.locked_until);
    if (!Number.isNaN(lockedMs) && lockedMs > Date.now()) {
      return {
        allowed: false,
        retryAfterSeconds: Math.max(1, Math.ceil((lockedMs - Date.now()) / 1000)),
      };
    }
  }

  const windowStartMs = Date.parse(row.window_start);
  if (Number.isNaN(windowStartMs) || Date.now() - windowStartMs > RATE_LIMIT_WINDOW_MS) {
    db.prepare('DELETE FROM login_attempts WHERE ip_hash = ?').run(ipHash);
    return { allowed: true };
  }

  return { allowed: true };
}

export async function recordLoginFailure(ipHash: string): Promise<void> {
  const db = getDb();
  const row = db
    .prepare('SELECT attempt_count, window_start FROM login_attempts WHERE ip_hash = ?')
    .get(ipHash) as { attempt_count: number; window_start: string } | undefined;

  const nowIso = new Date().toISOString();
  if (!row) {
    db.prepare(
      'INSERT INTO login_attempts (ip_hash, attempt_count, window_start, locked_until) VALUES (?, 1, ?, NULL)'
    ).run(ipHash, nowIso);
    return;
  }

  const windowStartMs = Date.parse(row.window_start);
  if (Number.isNaN(windowStartMs) || Date.now() - windowStartMs > RATE_LIMIT_WINDOW_MS) {
    db.prepare(
      'UPDATE login_attempts SET attempt_count = 1, window_start = ?, locked_until = NULL WHERE ip_hash = ?'
    ).run(nowIso, ipHash);
    return;
  }

  const nextCount = Number(row.attempt_count) + 1;
  const lockedUntil =
    nextCount >= MAX_LOGIN_ATTEMPTS ? new Date(Date.now() + LOCKOUT_MS).toISOString() : null;

  db.prepare(
    'UPDATE login_attempts SET attempt_count = ?, locked_until = ? WHERE ip_hash = ?'
  ).run(nextCount, lockedUntil, ipHash);
}

export async function clearLoginFailures(ipHash: string): Promise<void> {
  const db = getDb();
  db.prepare('DELETE FROM login_attempts WHERE ip_hash = ?').run(ipHash);
}
