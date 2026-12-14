import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';
import type { Post } from '@/lib/types';

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slug || typeof slug !== 'string') {
    return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
  }

  const db = getDb();
  const post = db
    .prepare(
      `SELECT id, title, slug, caption, alt_text, image_url, cloudinary_public_id,
              width, height, format, status, view_count, created_at, updated_at, published_at
       FROM posts
       WHERE slug = ? AND status = 'published'
       LIMIT 1`
    )
    .get(slug) as Post | undefined;

  if (!post) {
    return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
  }

  const related = db
    .prepare(
      `SELECT id, title, slug, caption, alt_text, image_url, cloudinary_public_id,
              width, height, format, status, view_count, created_at, updated_at, published_at
       FROM posts
       WHERE status = 'published' AND id != ?
       ORDER BY COALESCE(published_at, created_at) DESC, id DESC
       LIMIT 4`
    )
    .all(post.id) as unknown as Post[];

  return NextResponse.json({ post, related });
}
