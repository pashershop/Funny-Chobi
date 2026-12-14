import { NextResponse } from 'next/server';
import { requireAdmin, requireAdminWithCsrf } from '@/lib/auth';
import { getDb } from '@/lib/db';
import type { Post } from '@/lib/types';
import { sanitizeText, validatePostInput } from '@/lib/validation';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit') || '20', 10) || 20));
  const offset = (page - 1) * limit;
  const statusFilter = url.searchParams.get('status') || 'all';
  const query = sanitizeText(url.searchParams.get('q') || '', 120);

  const conditions: string[] = [];
  const params: (string | number)[] = [];

  if (statusFilter === 'draft' || statusFilter === 'published') {
    conditions.push('status = ?');
    params.push(statusFilter);
  }
  if (query) {
    conditions.push('(title LIKE ? OR caption LIKE ? OR slug LIKE ?)');
    const likePattern = `%${query}%`;
    params.push(likePattern, likePattern, likePattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const db = getDb();

  const totalRow = db
    .prepare(`SELECT COUNT(*) as total FROM posts ${whereClause}`)
    .get(...params) as { total: number } | undefined;
  const total = Number(totalRow?.total ?? 0);

  const posts = db
    .prepare(
      `SELECT id, title, slug, caption, alt_text, image_url, cloudinary_public_id,
              width, height, format, status, view_count, created_at, updated_at, published_at
       FROM posts
       ${whereClause}
       ORDER BY created_at DESC, id DESC
       LIMIT ? OFFSET ?`
    )
    .all(...params, limit, offset) as unknown as Post[];

  return NextResponse.json({
    posts,
    page,
    limit,
    total,
    hasMore: offset + posts.length < total,
  });
}

export async function POST(request: Request) {
  const auth = await requireAdminWithCsrf(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  const validated = validatePostInput(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const { data } = validated;
  const db = getDb();

  const existingSlug = db
    .prepare('SELECT id FROM posts WHERE slug = ? LIMIT 1')
    .get(data.slug) as { id: number } | undefined;

  if (existingSlug) {
    return NextResponse.json(
      { error: `The URL slug "${data.slug}" is already in use. Please choose another.` },
      { status: 409 }
    );
  }

  const nowIso = new Date().toISOString();
  const publishedAt = data.status === 'published' ? nowIso : null;

  const insertResult = db
    .prepare(
      `INSERT INTO posts (
        title, slug, caption, alt_text, image_url, cloudinary_public_id,
        width, height, format, status, view_count, created_at, updated_at, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`
    )
    .run(
      data.title,
      data.slug,
      data.caption,
      data.alt_text,
      data.image_url,
      data.cloudinary_public_id,
      data.width,
      data.height,
      data.format,
      data.status,
      nowIso,
      nowIso,
      publishedAt
    );

  const created = db
    .prepare('SELECT * FROM posts WHERE id = ? LIMIT 1')
    .get(Number(insertResult.lastInsertRowid)) as Post | undefined;

  return NextResponse.json({ post: created }, { status: 201 });
}
