import { NextResponse } from 'next/server';
import { getClientIpHash } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { sha256Hex } from '@/lib/security';

export async function POST(
  request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  if (!slug) {
    return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
  }

  const db = getDb();
  const post = db
    .prepare("SELECT id, view_count FROM posts WHERE slug = ? AND status = 'published' LIMIT 1")
    .get(slug) as { id: number; view_count: number } | undefined;

  if (!post) {
    return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
  }

  const ipHash = await getClientIpHash(request);
  const ua = (request.headers.get('user-agent') || '').slice(0, 120);
  const viewerHash = await sha256Hex(`${ipHash}:${ua}`);
  const viewedDate = new Date().toISOString().slice(0, 10);

  const insertResult = db
    .prepare(
      `INSERT OR IGNORE INTO post_views (post_id, viewer_hash, viewed_date)
       VALUES (?, ?, ?)`
    )
    .run(post.id, viewerHash, viewedDate);

  let viewCount = Number(post.view_count);
  if (Number(insertResult.changes) > 0) {
    db.prepare('UPDATE posts SET view_count = view_count + 1 WHERE id = ?').run(post.id);
    viewCount += 1;
  }

  return NextResponse.json({
    counted: Number(insertResult.changes) > 0,
    viewCount,
  });
}
