import fs from 'node:fs';
import path from 'node:path';
import { NextResponse } from 'next/server';
import { requireAdmin, requireAdminWithCsrf } from '@/lib/auth';
import { destroyCloudinaryAsset, getCloudinaryConfig } from '@/lib/cloudinary';
import { getDb } from '@/lib/db';
import type { Post } from '@/lib/types';
import { validatePostInput } from '@/lib/validation';

function parsePostId(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdmin(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const postId = parsePostId(id);
  if (!postId) {
    return NextResponse.json({ error: 'Invalid post ID.' }, { status: 400 });
  }

  const db = getDb();
  const post = db.prepare('SELECT * FROM posts WHERE id = ? LIMIT 1').get(postId) as
    | Post
    | undefined;

  if (!post) {
    return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
  }

  return NextResponse.json({ post });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminWithCsrf(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const postId = parsePostId(id);
  if (!postId) {
    return NextResponse.json({ error: 'Invalid post ID.' }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare('SELECT * FROM posts WHERE id = ? LIMIT 1').get(postId) as
    | Post
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  // Support quick status toggle or full post update
  const mergedBody: Record<string, unknown> = {
    title: body.title ?? existing.title,
    slug: body.slug ?? existing.slug,
    caption: body.caption ?? existing.caption,
    alt_text: body.alt_text ?? existing.alt_text,
    image_url: body.image_url ?? existing.image_url,
    cloudinary_public_id: body.cloudinary_public_id ?? existing.cloudinary_public_id,
    width: body.width ?? existing.width,
    height: body.height ?? existing.height,
    format: body.format ?? existing.format,
    status: body.status ?? existing.status,
  };

  const validated = validatePostInput(mergedBody);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const { data } = validated;

  if (data.slug !== existing.slug) {
    const conflict = db
      .prepare('SELECT id FROM posts WHERE slug = ? AND id != ? LIMIT 1')
      .get(data.slug, postId) as { id: number } | undefined;
    if (conflict) {
      return NextResponse.json(
        { error: `The URL slug "${data.slug}" is already in use.` },
        { status: 409 }
      );
    }
  }

  const nowIso = new Date().toISOString();
  const publishedAt =
    data.status === 'published' ? existing.published_at || nowIso : null;

  db.prepare(
    `UPDATE posts SET
      title = ?,
      slug = ?,
      caption = ?,
      alt_text = ?,
      image_url = ?,
      cloudinary_public_id = ?,
      width = ?,
      height = ?,
      format = ?,
      status = ?,
      updated_at = ?,
      published_at = ?
     WHERE id = ?`
  ).run(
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
    publishedAt,
    postId
  );

  const updated = db.prepare('SELECT * FROM posts WHERE id = ? LIMIT 1').get(postId) as
    | Post
    | undefined;

  return NextResponse.json({ post: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAdminWithCsrf(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  const postId = parsePostId(id);
  if (!postId) {
    return NextResponse.json({ error: 'Invalid post ID.' }, { status: 400 });
  }

  const db = getDb();
  const existing = db.prepare('SELECT * FROM posts WHERE id = ? LIMIT 1').get(postId) as
    | Post
    | undefined;

  if (!existing) {
    return NextResponse.json({ error: 'Post not found.' }, { status: 404 });
  }

  // Delete database record first so public links stop resolving immediately
  db.prepare('DELETE FROM posts WHERE id = ?').run(postId);

  // Clean up remote Cloudinary asset if present
  if (existing.cloudinary_public_id) {
    const cloudinary = getCloudinaryConfig();
    if (cloudinary) {
      await destroyCloudinaryAsset(cloudinary, existing.cloudinary_public_id);
    }
  }

  // Clean up local uploaded file safely if stored under /uploads/
  if (existing.image_url.startsWith('/uploads/')) {
    const uploadsBase = path.resolve(process.cwd(), 'public', 'uploads');
    const filename = path.basename(existing.image_url);
    const resolved = path.resolve(uploadsBase, filename);
    if (resolved.startsWith(uploadsBase + path.sep) && fs.existsSync(resolved)) {
      try {
        fs.unlinkSync(resolved);
      } catch {
        // Ignore cleanup failure
      }
    }
  }

  return NextResponse.json({ deleted: true, id: postId });
}
