import type { PagesFunction } from '../../types/cloudflare';
import { getOptimizedImageUrl } from '../../lib/image-url';
import { resolveWorkerSiteUrl } from '../_lib/security';

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const onRequestGet: PagesFunction = async (context) => {
  const { request, env, params } = context;
  const slug = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const siteUrl = resolveWorkerSiteUrl(env, request);

  if (!slug || !env.DB) {
    return context.next();
  }

  const post = await env.DB.prepare(
    `SELECT title, slug, caption, alt_text, image_url, width, height, published_at, created_at
     FROM posts
     WHERE slug = ? AND status = 'published'
     LIMIT 1`
  )
    .bind(slug)
    .first<{
      title: string;
      slug: string;
      caption: string;
      alt_text: string;
      image_url: string;
      width: number;
      height: number;
      published_at: string | null;
      created_at: string;
    }>();

  if (!post) {
    if (env.ASSETS) {
      const notFoundRes = await env.ASSETS.fetch(new URL('/404.html', request.url).toString());
      return new Response(notFoundRes.body, {
        status: 404,
        headers: { 'Content-Type': 'text/html; charset=utf-8' },
      });
    }
    return new Response('Not found', { status: 404 });
  }

  const baseResponse = env.ASSETS
    ? await env.ASSETS.fetch(new URL('/post.html', request.url).toString())
    : await context.next();

  const settings = await env.DB.prepare('SELECT site_name FROM site_settings WHERE id = 1').first<{
    site_name: string;
  }>();
  const siteName = settings?.site_name || 'Funny Chobi';

  const canonicalUrl = `${siteUrl}/post/${encodeURIComponent(post.slug)}`;
  const rawOgUrl = getOptimizedImageUrl(post.image_url, {
    width: 1200,
    quality: 'auto',
    format: 'auto',
  });
  const ogImage = rawOgUrl.startsWith('http')
    ? rawOgUrl
    : `${siteUrl}${rawOgUrl.startsWith('/') ? '' : '/'}${rawOgUrl}`;

  const title = escapeHtml(`${post.title} — ${siteName}`);
  const desc = escapeHtml((post.caption || post.alt_text || post.title).slice(0, 160));
  const safeUrl = escapeHtml(canonicalUrl);
  const safeImage = escapeHtml(ogImage);
  const safeAlt = escapeHtml(post.alt_text || post.title);

  const metaBlock = `
    <title>${title}</title>
    <meta name="description" content="${desc}" />
    <link rel="canonical" href="${safeUrl}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="${escapeHtml(siteName)}" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${desc}" />
    <meta property="og:url" content="${safeUrl}" />
    <meta property="og:image" content="${safeImage}" />
    <meta property="og:image:alt" content="${safeAlt}" />
    ${post.width > 0 ? `<meta property="og:image:width" content="${post.width}" />` : ''}
    ${post.height > 0 ? `<meta property="og:image:height" content="${post.height}" />` : ''}
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${desc}" />
    <meta name="twitter:image" content="${safeImage}" />
  `;

  const html = await baseResponse.text();
  const cleaned = html
    .replace(/<title>[\s\S]*?<\/title>/i, '')
    .replace(/<meta[^>]+name=["']description["'][^>]*>/gi, '')
    .replace(/<meta[^>]+property=["']og:[^"']+["'][^>]*>/gi, '')
    .replace(/<meta[^>]+name=["']twitter:[^"']+["'][^>]*>/gi, '')
    .replace(/<link[^>]+rel=["']canonical["'][^>]*>/gi, '');

  const injected = cleaned.replace('</head>', `${metaBlock}\n</head>`);
  const headers = new Headers(baseResponse.headers);
  headers.set('Content-Type', 'text/html; charset=utf-8');
  return new Response(injected, {
    status: 200,
    headers,
  });
};
