import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import type { Post } from '@/lib/types';

export async function GET(request: Request) {
  const url = new URL(request.url);
  const page = Math.max(1, parseInt(url.searchParams.get('page') || '1', 10) || 1);
  const limit = Math.min(24, Math.max(1, parseInt(url.searchParams.get('limit') || '12', 10) || 12));
  const offset = (page - 1) * limit;

  const db = getDb();

  const totalRow = db
    .prepare("SELECT COUNT(*) as total FROM posts WHERE status = 'published'")
    .get() as { total: number } | undefined;
  const total = Number(totalRow?.total ?? 0);

  const posts = db
    .prepare(
      `SELECT id, title, slug, caption, alt_text, image_url, cloudinary_public_id,
              width, height, format, status, view_count, created_at, updated_at, published_at
       FROM posts
       WHERE status = 'published'
       ORDER BY COALESCE(published_at, created_at) DESC, id DESC
       LIMIT ? OFFSET ?`
    )
    .all(limit, offset) as unknown as Post[];

  return NextResponse.json({
    posts,
    page,
    limit,
    total,
    hasMore: offset + posts.length < total,
  });
}
