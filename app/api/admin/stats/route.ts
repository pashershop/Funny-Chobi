import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getEnvironmentStatus } from '@/lib/site';
import type { Post } from '@/lib/types';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const db = getDb();
  const counts = db
    .prepare(
      `SELECT
        SUM(CASE WHEN status = 'published' THEN 1 ELSE 0 END) as published_count,
        SUM(CASE WHEN status = 'draft' THEN 1 ELSE 0 END) as draft_count,
        COALESCE(SUM(view_count), 0) as total_views
       FROM posts`
    )
    .get() as
    | {
        published_count: number | null;
        draft_count: number | null;
        total_views: number | null;
      }
    | undefined;

  const recentPosts = db
    .prepare(
      `SELECT id, title, slug, caption, alt_text, image_url, cloudinary_public_id,
              width, height, format, status, view_count, created_at, updated_at, published_at
       FROM posts
       ORDER BY created_at DESC, id DESC
       LIMIT 6`
    )
    .all() as unknown as Post[];

  return NextResponse.json({
    stats: {
      publishedCount: Number(counts?.published_count ?? 0),
      draftCount: Number(counts?.draft_count ?? 0),
      totalViews: Number(counts?.total_views ?? 0),
      recentPosts,
    },
    envStatus: getEnvironmentStatus(request),
  });
}
