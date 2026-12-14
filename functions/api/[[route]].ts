import type { PagesFunction } from '../../types/cloudflare';
import { hashPassword } from '../../lib/security';
import {
  ALLOWED_IMAGE_MIME_TYPES,
  MAX_IMAGE_SIZE_BYTES,
  isValidEmail,
  sanitizeText,
  validatePostInput,
  validateSettingsInput,
} from '../../lib/validation';
import {
  authenticateWorkerAdmin,
  buildCookieHeader,
  constantTimeEqual,
  destroyCloudinaryImage,
  generateRandomHex,
  getIpHash,
  jsonResponse,
  resolveWorkerSiteUrl,
  sha256Hex,
  signCloudinaryParams,
  verifyOriginMatchesHost,
  verifyPassword,
} from '../_lib/security';

export const onRequest: PagesFunction = async (context) => {
  const { request, env } = context;
  const db = env.DB;
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '');
  const method = request.method.toUpperCase();

  // 1. Health Check
  if (path === '/api/health' && method === 'GET') {
    await db.prepare('SELECT 1').first();
    return jsonResponse({
      ok: true,
      service: 'funny-chobi',
      databaseMode: 'cloudflare-d1',
      cloudinaryConfigured: Boolean(
        env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
      ),
      siteUrlConfigured: Boolean(env.SITE_URL),
      siteUrlValue: resolveWorkerSiteUrl(env, request),
      adminSetupSecretConfigured: Boolean(env.ADMIN_SETUP_SECRET),
    });
  }

  // 2. Public Posts List
  if (path === '/api/posts' && method === 'GET') {
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(24, Math.max(1, parseInt(url.searchParams.get('limit') || '12', 10) || 12));
    const offset = (page - 1) * limit;

    const totalRow = await db
      .prepare("SELECT COUNT(*) as total FROM posts WHERE status = 'published'")
      .first<{ total: number }>();
    const total = Number(totalRow?.total ?? 0);

    const rows = await db
      .prepare(
        `SELECT id, title, slug, caption, alt_text, image_url, cloudinary_public_id,
                width, height, format, status, view_count, created_at, updated_at, published_at
         FROM posts
         WHERE status = 'published'
         ORDER BY COALESCE(published_at, created_at) DESC, id DESC
         LIMIT ? OFFSET ?`
      )
      .bind(limit, offset)
      .all();

    return jsonResponse({
      posts: rows.results,
      page,
      limit,
      total,
      hasMore: offset + rows.results.length < total,
    });
  }

  // 3. Public Post View Counter
  const viewMatch = path.match(/^\/api\/posts\/([^/]+)\/view$/);
  if (viewMatch && method === 'POST') {
    const slug = decodeURIComponent(viewMatch[1]);
    const post = await db
      .prepare("SELECT id, view_count FROM posts WHERE slug = ? AND status = 'published' LIMIT 1")
      .bind(slug)
      .first<{ id: number; view_count: number }>();

    if (!post) {
      return jsonResponse({ error: 'Post not found.' }, 404);
    }

    const ipHash = await getIpHash(request);
    const ua = (request.headers.get('user-agent') || '').slice(0, 120);
    const viewerHash = await sha256Hex(`${ipHash}:${ua}`);
    const viewedDate = new Date().toISOString().slice(0, 10);

    const res = await db
      .prepare('INSERT OR IGNORE INTO post_views (post_id, viewer_hash, viewed_date) VALUES (?, ?, ?)')
      .bind(post.id, viewerHash, viewedDate)
      .run();

    let viewCount = Number(post.view_count);
    if ((res.meta.changes ?? 0) > 0) {
      await db.prepare('UPDATE posts SET view_count = view_count + 1 WHERE id = ?').bind(post.id).run();
      viewCount += 1;
    }

    return jsonResponse({ counted: (res.meta.changes ?? 0) > 0, viewCount });
  }

  // 4. Public Single Post
  const singlePostMatch = path.match(/^\/api\/posts\/([^/]+)$/);
  if (singlePostMatch && method === 'GET') {
    const slug = decodeURIComponent(singlePostMatch[1]);
    const post = await db
      .prepare(
        `SELECT id, title, slug, caption, alt_text, image_url, cloudinary_public_id,
                width, height, format, status, view_count, created_at, updated_at, published_at
         FROM posts
         WHERE slug = ? AND status = 'published'
         LIMIT 1`
      )
      .bind(slug)
      .first<{ id: number }>();

    if (!post) {
      return jsonResponse({ error: 'Post not found.' }, 404);
    }

    const related = await db
      .prepare(
        `SELECT id, title, slug, caption, alt_text, image_url, cloudinary_public_id,
                width, height, format, status, view_count, created_at, updated_at, published_at
         FROM posts
         WHERE status = 'published' AND id != ?
         ORDER BY COALESCE(published_at, created_at) DESC, id DESC
         LIMIT 4`
      )
      .bind(post.id)
      .all();

    return jsonResponse({ post, related: related.results });
  }

  // 5. Public Settings
  if (path === '/api/settings' && method === 'GET') {
    const settings = await db.prepare('SELECT * FROM site_settings WHERE id = 1').first();
    return jsonResponse({ settings });
  }

  // 6. Admin Session Status
  if (path === '/api/admin/session' && method === 'GET') {
    const countRow = await db.prepare('SELECT COUNT(*) as count FROM admins').first<{ count: number }>();
    const initialized = Number(countRow?.count ?? 0) > 0;
    const auth = await authenticateWorkerAdmin(request, db, false);
    const envStatus = {
      databaseConnected: true,
      databaseMode: 'cloudflare-d1',
      cloudinaryConfigured: Boolean(
        env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
      ),
      siteUrlConfigured: Boolean(env.SITE_URL),
      siteUrlValue: resolveWorkerSiteUrl(env, request),
      adminSetupSecretConfigured: Boolean(env.ADMIN_SETUP_SECRET),
    };

    if (!auth.ok) {
      return jsonResponse({
        initialized,
        requiresSetupSecret: Boolean((env.ADMIN_SETUP_SECRET || '').trim()),
        authenticated: false,
        admin: null,
        csrfToken: null,
        envStatus,
      });
    }

    return jsonResponse({
      initialized,
      requiresSetupSecret: Boolean((env.ADMIN_SETUP_SECRET || '').trim()),
      authenticated: true,
      admin: auth.admin,
      csrfToken: auth.csrfToken,
      envStatus,
    });
  }

  // 7. One-Time Admin Setup
  if (path === '/api/admin/setup' && method === 'POST') {
    if (!verifyOriginMatchesHost(request)) {
      return jsonResponse({ error: 'Invalid request origin.' }, 403);
    }
    const countRow = await db.prepare('SELECT COUNT(*) as count FROM admins').first<{ count: number }>();
    if (Number(countRow?.count ?? 0) > 0) {
      return jsonResponse({ error: 'Admin account already initialized.' }, 403);
    }

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const configuredSecret = (env.ADMIN_SETUP_SECRET || '').trim();
    if (configuredSecret) {
      const provided = sanitizeText(body.setupSecret, 256);
      if (!provided || !constantTimeEqual(provided, configuredSecret)) {
        return jsonResponse({ error: 'Invalid setup secret.' }, 403);
      }
    }

    const email = sanitizeText(body.email, 254).toLowerCase();
    const name = sanitizeText(body.name, 80) || 'Gallery Owner';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!isValidEmail(email) || password.length < 10 || password.length > 128) {
      return jsonResponse({ error: 'Valid email and 10+ char password required.' }, 400);
    }

    const { hash, salt } = await hashPassword(password);
    const insert = await db
      .prepare('INSERT INTO admins (email, name, password_hash, password_salt, role) VALUES (?, ?, ?, ?, ?)')
      .bind(email, name, hash, salt, 'owner')
      .run();

    const adminId = Number(insert.meta.last_row_id);
    const rawToken = generateRandomHex(32);
    const tokenHash = await sha256Hex(rawToken);
    const csrfToken = generateRandomHex(24);
    const expiresAt = new Date(Date.now() + 7 * 86400 * 1000).toISOString();
    const ipHash = await getIpHash(request);

    await db
      .prepare(
        'INSERT INTO sessions (admin_id, token_hash, csrf_token, user_agent, ip_hash, expires_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .bind(adminId, tokenHash, csrfToken, (request.headers.get('user-agent') || '').slice(0, 250), ipHash, expiresAt)
      .run();

    return jsonResponse(
      {
        authenticated: true,
        admin: { id: adminId, email, name, role: 'owner', created_at: new Date().toISOString() },
        csrfToken,
      },
      201,
      { 'Set-Cookie': buildCookieHeader(request, rawToken) }
    );
  }

  // 8. Admin Login (with D1 rate limiting)
  if (path === '/api/admin/login' && method === 'POST') {
    if (!verifyOriginMatchesHost(request)) {
      return jsonResponse({ error: 'Invalid request origin.' }, 403);
    }
    const ipHash = await getIpHash(request);
    const attemptRow = await db
      .prepare('SELECT attempt_count, window_start, locked_until FROM login_attempts WHERE ip_hash = ?')
      .bind(ipHash)
      .first<{ attempt_count: number; window_start: string; locked_until: string | null }>();

    if (attemptRow?.locked_until && Date.parse(attemptRow.locked_until) > Date.now()) {
      return jsonResponse({ error: 'Too many login attempts. Try again later.' }, 429);
    }

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const email = sanitizeText(body.email, 254).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    const admin = isValidEmail(email)
      ? await db
          .prepare('SELECT id, email, name, password_hash, password_salt, role, created_at FROM admins WHERE email = ? LIMIT 1')
          .bind(email)
          .first<{
            id: number;
            email: string;
            name: string;
            password_hash: string;
            password_salt: string;
            role: string;
            created_at: string;
          }>()
      : null;

    const valid = admin
      ? await verifyPassword(password, admin.password_hash, admin.password_salt)
      : false;

    if (!admin || !valid) {
      const nowIso = new Date().toISOString();
      const nextCount = attemptRow ? Number(attemptRow.attempt_count) + 1 : 1;
      const lockedUntil = nextCount >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
      await db
        .prepare(
          `INSERT INTO login_attempts (ip_hash, attempt_count, window_start, locked_until)
           VALUES (?, ?, ?, ?)
           ON CONFLICT(ip_hash) DO UPDATE SET attempt_count = excluded.attempt_count, locked_until = excluded.locked_until`
        )
        .bind(ipHash, nextCount, attemptRow?.window_start || nowIso, lockedUntil)
        .run();
      return jsonResponse({ error: 'Invalid email or password.' }, 401);
    }

    await db.prepare('DELETE FROM login_attempts WHERE ip_hash = ?').bind(ipHash).run();

    const rawToken = generateRandomHex(32);
    const tokenHash = await sha256Hex(rawToken);
    const csrfToken = generateRandomHex(24);
    const expiresAt = new Date(Date.now() + 7 * 86400 * 1000).toISOString();

    await db
      .prepare(
        'INSERT INTO sessions (admin_id, token_hash, csrf_token, user_agent, ip_hash, expires_at) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .bind(admin.id, tokenHash, csrfToken, (request.headers.get('user-agent') || '').slice(0, 250), ipHash, expiresAt)
      .run();

    return jsonResponse(
      {
        authenticated: true,
        admin: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          role: admin.role,
          created_at: admin.created_at,
        },
        csrfToken,
      },
      200,
      { 'Set-Cookie': buildCookieHeader(request, rawToken) }
    );
  }

  // 9. Admin Logout
  if (path === '/api/admin/logout' && method === 'POST') {
    const auth = await authenticateWorkerAdmin(request, db, true);
    if (!auth.ok) return auth.response;
    await db.prepare('DELETE FROM sessions WHERE id = ?').bind(auth.sessionId).run();
    return jsonResponse({ authenticated: false }, 200, {
      'Set-Cookie': buildCookieHeader(request, '', 0),
    });
  }

  // 10. Admin Stats
  if (path === '/api/admin/stats' && method === 'GET') {
    const auth = await authenticateWorkerAdmin(request, db, false);
    if (!auth.ok) return auth.response;

    const counts = await db
      .prepare(
        `SELECT
          SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published_count,
          SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_count,
          COALESCE(SUM(view_count), 0) as total_views
         FROM posts`
      )
      .first<{ published_count: number; draft_count: number; total_views: number }>();

    const recent = await db
      .prepare('SELECT * FROM posts ORDER BY created_at DESC, id DESC LIMIT 6')
      .all();

    return jsonResponse({
      stats: {
        publishedCount: Number(counts?.published_count ?? 0),
        draftCount: Number(counts?.draft_count ?? 0),
        totalViews: Number(counts?.total_views ?? 0),
        recentPosts: recent.results,
      },
      envStatus: {
        databaseConnected: true,
        databaseMode: 'cloudflare-d1',
        cloudinaryConfigured: Boolean(
          env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
        ),
        siteUrlConfigured: Boolean(env.SITE_URL),
        siteUrlValue: resolveWorkerSiteUrl(env, request),
        adminSetupSecretConfigured: Boolean(env.ADMIN_SETUP_SECRET),
      },
    });
  }

  // 11. Admin Upload Sign
  if (path === '/api/admin/upload-sign' && method === 'POST') {
    const auth = await authenticateWorkerAdmin(request, db, true);
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const mimeType = typeof body.mimeType === 'string' ? body.mimeType : '';
    const size = Number(body.size) || 0;

    if (!ALLOWED_IMAGE_MIME_TYPES.includes(mimeType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
      return jsonResponse({ error: 'Unsupported image format.' }, 400);
    }
    if (size <= 0 || size > MAX_IMAGE_SIZE_BYTES) {
      return jsonResponse({ error: 'Image size must be between 1 byte and 10 MB.' }, 400);
    }

    const signed = await signCloudinaryParams(env, 'funny-chobi');
    if (!signed) {
      return jsonResponse({ error: 'Cloudinary credentials are not configured.' }, 503);
    }
    return jsonResponse({ mode: 'cloudinary', ...signed });
  }

  // 12. Admin Posts List & Create
  if (path === '/api/admin/posts' && method === 'GET') {
    const auth = await authenticateWorkerAdmin(request, db, false);
    if (!auth.ok) return auth.response;

    const statusFilter = url.searchParams.get('status') || 'all';
    const q = sanitizeText(url.searchParams.get('q') || '', 120);
    const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || '20', 10) || 20));
    const offset = (page - 1) * limit;

    const conditions: string[] = [];
    const bindings: (string | number)[] = [];
    if (statusFilter === 'draft' || statusFilter === 'published') {
      conditions.push('status = ?');
      bindings.push(statusFilter);
    }
    if (q) {
      conditions.push('(title LIKE ? OR caption LIKE ? OR slug LIKE ?)');
      bindings.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const totalRow = await db
      .prepare(`SELECT COUNT(*) as total FROM posts ${where}`)
      .bind(...bindings)
      .first<{ total: number }>();

    const rows = await db
      .prepare(`SELECT * FROM posts ${where} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`)
      .bind(...bindings, limit, offset)
      .all();

    return jsonResponse({
      posts: rows.results,
      page,
      limit,
      total: Number(totalRow?.total ?? 0),
      hasMore: offset + rows.results.length < Number(totalRow?.total ?? 0),
    });
  }

  if (path === '/api/admin/posts' && method === 'POST') {
    const auth = await authenticateWorkerAdmin(request, db, true);
    if (!auth.ok) return auth.response;

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const validated = validatePostInput(body);
    if (!validated.ok) return jsonResponse({ error: validated.error }, 400);

    const d = validated.data;
    const conflict = await db.prepare('SELECT id FROM posts WHERE slug = ? LIMIT 1').bind(d.slug).first();
    if (conflict) return jsonResponse({ error: 'URL slug already exists.' }, 409);

    const nowIso = new Date().toISOString();
    const publishedAt = d.status === 'published' ? nowIso : null;

    const insert = await db
      .prepare(
        `INSERT INTO posts (
          title, slug, caption, alt_text, image_url, cloudinary_public_id,
          width, height, format, status, view_count, created_at, updated_at, published_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
      )
      .bind(
        d.title,
        d.slug,
        d.caption,
        d.alt_text,
        d.image_url,
        d.cloudinary_public_id,
        d.width,
        d.height,
        d.format,
        d.status,
        nowIso,
        nowIso,
        publishedAt
      )
      .run();

    const created = await db
      .prepare('SELECT * FROM posts WHERE id = ? LIMIT 1')
      .bind(Number(insert.meta.last_row_id))
      .first();

    return jsonResponse({ post: created }, 201);
  }

  // 13. Admin Single Post CRUD
  const adminPostMatch = path.match(/^\/api\/admin\/posts\/(\d+)$/);
  if (adminPostMatch) {
    const postId = Number(adminPostMatch[1]);
    if (method === 'GET') {
      const auth = await authenticateWorkerAdmin(request, db, false);
      if (!auth.ok) return auth.response;
      const post = await db.prepare('SELECT * FROM posts WHERE id = ? LIMIT 1').bind(postId).first();
      if (!post) return jsonResponse({ error: 'Post not found.' }, 404);
      return jsonResponse({ post });
    }

    if (method === 'PATCH') {
      const auth = await authenticateWorkerAdmin(request, db, true);
      if (!auth.ok) return auth.response;
      const existing = await db
        .prepare('SELECT * FROM posts WHERE id = ? LIMIT 1')
        .bind(postId)
        .first<Record<string, unknown>>();
      if (!existing) return jsonResponse({ error: 'Post not found.' }, 404);

      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const validated = validatePostInput({ ...existing, ...body });
      if (!validated.ok) return jsonResponse({ error: validated.error }, 400);
      const d = validated.data;

      if (d.slug !== existing.slug) {
        const conflict = await db
          .prepare('SELECT id FROM posts WHERE slug = ? AND id != ? LIMIT 1')
          .bind(d.slug, postId)
          .first();
        if (conflict) return jsonResponse({ error: 'URL slug already exists.' }, 409);
      }

      const nowIso = new Date().toISOString();
      const publishedAt =
        d.status === 'published' ? (existing.published_at as string | null) || nowIso : null;

      await db
        .prepare(
          `UPDATE posts SET title = ?, slug = ?, caption = ?, alt_text = ?,
           image_url = ?, cloudinary_public_id = ?, width = ?, height = ?, format = ?,
           status = ?, updated_at = ?, published_at = ? WHERE id = ?`
        )
        .bind(
          d.title,
          d.slug,
          d.caption,
          d.alt_text,
          d.image_url,
          d.cloudinary_public_id,
          d.width,
          d.height,
          d.format,
          d.status,
          nowIso,
          publishedAt,
          postId
        )
        .run();

      const updated = await db.prepare('SELECT * FROM posts WHERE id = ? LIMIT 1').bind(postId).first();
      return jsonResponse({ post: updated });
    }

    if (method === 'DELETE') {
      const auth = await authenticateWorkerAdmin(request, db, true);
      if (!auth.ok) return auth.response;
      const existing = await db
        .prepare('SELECT cloudinary_public_id FROM posts WHERE id = ? LIMIT 1')
        .bind(postId)
        .first<{ cloudinary_public_id?: string }>();
      if (!existing) return jsonResponse({ error: 'Post not found.' }, 404);

      await db.prepare('DELETE FROM posts WHERE id = ?').bind(postId).run();
      if (existing.cloudinary_public_id) {
        await destroyCloudinaryImage(env, existing.cloudinary_public_id);
      }
      return jsonResponse({ deleted: true, id: postId });
    }
  }

  // 14. Admin Settings
  if (path === '/api/admin/settings') {
    if (method === 'GET') {
      const auth = await authenticateWorkerAdmin(request, db, false);
      if (!auth.ok) return auth.response;
      const settings = await db.prepare('SELECT * FROM site_settings WHERE id = 1').first();
      return jsonResponse({ settings });
    }
    if (method === 'PUT') {
      const auth = await authenticateWorkerAdmin(request, db, true);
      if (!auth.ok) return auth.response;
      const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
      const validated = validateSettingsInput(body);
      if (!validated.ok) return jsonResponse({ error: validated.error }, 400);
      const d = validated.data;
      await db
        .prepare(
          `UPDATE site_settings SET site_name = ?, tagline = ?, logo_text = ?,
           seo_title = ?, seo_description = ?, facebook_url = ?, instagram_url = ?,
           twitter_url = ?, contact_email = ?, contact_location = ?, about_intro = ?,
           updated_at = ? WHERE id = 1`
        )
        .bind(
          d.site_name,
          d.tagline,
          d.logo_text,
          d.seo_title,
          d.seo_description,
          d.facebook_url,
          d.instagram_url,
          d.twitter_url,
          d.contact_email,
          d.contact_location,
          d.about_intro,
          new Date().toISOString()
        )
        .run();
      const settings = await db.prepare('SELECT * FROM site_settings WHERE id = 1').first();
      return jsonResponse({ settings });
    }
  }

  return jsonResponse({ error: 'Endpoint not found.' }, 404);
};
