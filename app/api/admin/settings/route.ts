import { NextResponse } from 'next/server';
import { requireAdmin, requireAdminWithCsrf } from '@/lib/auth';
import { getDb } from '@/lib/db';
import { getSiteSettings } from '@/lib/site';
import { validateSettingsInput } from '@/lib/validation';

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  return NextResponse.json({ settings: getSiteSettings() });
}

export async function PUT(request: Request) {
  const auth = await requireAdminWithCsrf(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid settings payload.' }, { status: 400 });
  }

  const validated = validateSettingsInput(body);
  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const { data } = validated;
  const db = getDb();
  const nowIso = new Date().toISOString();

  db.prepare(
    `UPDATE site_settings SET
      site_name = ?,
      tagline = ?,
      logo_text = ?,
      seo_title = ?,
      seo_description = ?,
      facebook_url = ?,
      instagram_url = ?,
      twitter_url = ?,
      contact_email = ?,
      contact_location = ?,
      about_intro = ?,
      updated_at = ?
     WHERE id = 1`
  ).run(
    data.site_name,
    data.tagline,
    data.logo_text,
    data.seo_title,
    data.seo_description,
    data.facebook_url,
    data.instagram_url,
    data.twitter_url,
    data.contact_email,
    data.contact_location,
    data.about_intro,
    nowIso
  );

  return NextResponse.json({ settings: getSiteSettings() });
}
