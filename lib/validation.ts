import type { PostStatus } from './types';

export const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
] as const;

export const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

export function slugify(input: string): string {
  const normalized = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .trim()
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

  return normalized || `chobi-${Date.now().toString(36)}`;
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && slug.length >= 2 && slug.length <= 100;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url) return true;
  if (url.startsWith('/')) {
    return !url.startsWith('//');
  }
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface ValidatedPostInput {
  title: string;
  slug: string;
  caption: string;
  alt_text: string;
  image_url: string;
  cloudinary_public_id: string;
  width: number;
  height: number;
  format: string;
  status: PostStatus;
}

export function validatePostInput(
  body: Record<string, unknown>
): { ok: true; data: ValidatedPostInput } | { ok: false; error: string } {
  const title = sanitizeText(body.title, 180);
  if (title.length < 2) {
    return { ok: false, error: 'Title must be at least 2 characters.' };
  }

  const rawSlug = sanitizeText(body.slug, 100);
  const slug = rawSlug ? rawSlug.toLowerCase() : slugify(title);
  if (!isValidSlug(slug)) {
    return {
      ok: false,
      error: 'Slug must use lowercase letters, numbers, and hyphens only.',
    };
  }

  const caption = sanitizeText(body.caption, 2000);
  const alt_text = sanitizeText(body.alt_text, 300) || title;

  const image_url = sanitizeText(body.image_url, 1000);
  if (!image_url || !isSafeHttpUrl(image_url)) {
    return { ok: false, error: 'A valid uploaded image URL is required.' };
  }

  const cloudinary_public_id = sanitizeText(body.cloudinary_public_id, 255);
  const width = Math.max(0, Math.min(20000, Math.round(Number(body.width) || 0)));
  const height = Math.max(0, Math.min(20000, Math.round(Number(body.height) || 0)));
  const format = sanitizeText(body.format, 16).replace(/[^a-zA-Z0-9]/g, '') || 'jpg';
  const status: PostStatus = body.status === 'published' ? 'published' : 'draft';

  return {
    ok: true,
    data: {
      title,
      slug,
      caption,
      alt_text,
      image_url,
      cloudinary_public_id,
      width,
      height,
      format,
      status,
    },
  };
}

export function validateSettingsInput(
  body: Record<string, unknown>
): {
  ok: true;
  data: {
    site_name: string;
    tagline: string;
    logo_text: string;
    seo_title: string;
    seo_description: string;
    facebook_url: string;
    instagram_url: string;
    twitter_url: string;
    contact_email: string;
    contact_location: string;
    about_intro: string;
  };
} | { ok: false; error: string } {
  const site_name = sanitizeText(body.site_name, 80);
  const tagline = sanitizeText(body.tagline, 180);
  const logo_text = sanitizeText(body.logo_text, 60);
  const seo_title = sanitizeText(body.seo_title, 120);
  const seo_description = sanitizeText(body.seo_description, 300);
  const facebook_url = sanitizeText(body.facebook_url, 300);
  const instagram_url = sanitizeText(body.instagram_url, 300);
  const twitter_url = sanitizeText(body.twitter_url, 300);
  const contact_email = sanitizeText(body.contact_email, 254);
  const contact_location = sanitizeText(body.contact_location, 120);
  const about_intro = sanitizeText(body.about_intro, 2000);

  if (!site_name || !logo_text) {
    return { ok: false, error: 'Website name and logo text are required.' };
  }
  if (contact_email && !isValidEmail(contact_email)) {
    return { ok: false, error: 'Contact email must be a valid email address.' };
  }
  for (const url of [facebook_url, instagram_url, twitter_url]) {
    if (url && !isSafeHttpUrl(url)) {
      return { ok: false, error: 'Social links must be valid http or https URLs.' };
    }
  }

  return {
    ok: true,
    data: {
      site_name,
      tagline,
      logo_text,
      seo_title: seo_title || `${site_name} — ${tagline}`,
      seo_description,
      facebook_url,
      instagram_url,
      twitter_url,
      contact_email,
      contact_location,
      about_intro,
    },
  };
}
