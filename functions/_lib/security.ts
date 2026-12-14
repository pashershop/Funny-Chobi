import type { CloudflareEnv, D1Database } from '../../types/cloudflare';
import {
  constantTimeEqual,
  generateRandomHex,
  isHttpsRequest,
  parseCookies,
  sha1Hex,
  sha256Hex,
  verifyOriginMatchesHost,
  verifyPassword,
} from '../../lib/security';

export const SESSION_COOKIE_NAME = 'fc_admin_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7;

export function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    },
  });
}

export async function getIpHash(request: Request): Promise<string> {
  const ip =
    request.headers.get('cf-connecting-ip') ||
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    'unknown';
  return sha256Hex(`ip:${ip}`);
}

export async function authenticateWorkerAdmin(
  request: Request,
  db: D1Database,
  requireCsrf = false
): Promise<
  | {
      ok: true;
      sessionId: number;
      csrfToken: string;
      admin: { id: number; email: string; name: string; role: string; created_at: string };
    }
  | { ok: false; response: Response }
> {
  if (requireCsrf && !verifyOriginMatchesHost(request)) {
    return { ok: false, response: jsonResponse({ error: 'Invalid request origin.' }, 403) };
  }

  const cookies = parseCookies(request.headers.get('cookie'));
  const rawToken = cookies[SESSION_COOKIE_NAME];
  if (!rawToken || rawToken.length < 32) {
    return { ok: false, response: jsonResponse({ error: 'Authentication required.' }, 401) };
  }

  const tokenHash = await sha256Hex(rawToken);
  const row = await db
    .prepare(
      `SELECT s.id as session_id, s.csrf_token, s.expires_at,
              a.id as admin_id, a.email, a.name, a.role, a.created_at
       FROM sessions s
       INNER JOIN admins a ON a.id = s.admin_id
       WHERE s.token_hash = ?
       LIMIT 1`
    )
    .bind(tokenHash)
    .first<{
      session_id: number;
      csrf_token: string;
      expires_at: string;
      admin_id: number;
      email: string;
      name: string;
      role: string;
      created_at: string;
    }>();

  if (!row) {
    return { ok: false, response: jsonResponse({ error: 'Authentication required.' }, 401) };
  }

  if (Date.parse(row.expires_at) <= Date.now()) {
    await db.prepare('DELETE FROM sessions WHERE id = ?').bind(row.session_id).run();
    return { ok: false, response: jsonResponse({ error: 'Session expired.' }, 401) };
  }

  if (requireCsrf) {
    const csrfHeader = request.headers.get('x-csrf-token') ?? '';
    if (!csrfHeader || !constantTimeEqual(csrfHeader, row.csrf_token)) {
      return {
        ok: false,
        response: jsonResponse({ error: 'Invalid or missing CSRF token.' }, 403),
      };
    }
  }

  return {
    ok: true,
    sessionId: row.session_id,
    csrfToken: row.csrf_token,
    admin: {
      id: row.admin_id,
      email: row.email,
      name: row.name,
      role: row.role,
      created_at: row.created_at,
    },
  };
}

export function buildCookieHeader(
  request: Request,
  rawToken: string,
  maxAge = SESSION_TTL_SECONDS
): string {
  const https = isHttpsRequest(request);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(rawToken)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${maxAge}`,
  ];
  if (https) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  return parts.join('; ');
}

export function resolveWorkerSiteUrl(env: CloudflareEnv, request: Request): string {
  const configured = (env.SITE_URL || env.APP_URL || '').trim();
  if (configured) return configured.replace(/\/+$/, '');
  return new URL(request.url).origin;
}

export async function signCloudinaryParams(
  env: CloudflareEnv,
  folder = 'funny-chobi'
): Promise<{
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
} | null> {
  const cloudName = (env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (env.CLOUDINARY_API_SECRET || '').trim();
  if (!cloudName || !apiKey || !apiSecret) return null;

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = await sha1Hex(`folder=${folder}&timestamp=${timestamp}${apiSecret}`);
  return { cloudName, apiKey, timestamp, folder, signature };
}

export async function destroyCloudinaryImage(
  env: CloudflareEnv,
  publicId: string
): Promise<void> {
  const cloudName = (env.CLOUDINARY_CLOUD_NAME || '').trim();
  const apiKey = (env.CLOUDINARY_API_KEY || '').trim();
  const apiSecret = (env.CLOUDINARY_API_SECRET || '').trim();
  if (!cloudName || !apiKey || !apiSecret || !publicId) return;

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = await sha1Hex(`public_id=${publicId}&timestamp=${timestamp}${apiSecret}`);
  const body = new URLSearchParams({
    public_id: publicId,
    api_key: apiKey,
    timestamp: String(timestamp),
    signature,
  });
  await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/destroy`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    }
  ).catch(() => {});
}

export {
  constantTimeEqual,
  generateRandomHex,
  sha256Hex,
  verifyOriginMatchesHost,
  verifyPassword,
};
