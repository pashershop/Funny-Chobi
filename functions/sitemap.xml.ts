import type { PagesFunction } from '../types/cloudflare';
import { resolveWorkerSiteUrl } from './_lib/security';

export const onRequestGet: PagesFunction = async (context) => {
  const { request, env } = context;
  const siteUrl = resolveWorkerSiteUrl(env, request);

  const rows = await env.DB.prepare(
    `SELECT slug, updated_at, published_at
     FROM posts
     WHERE status = 'published'
     ORDER BY COALESCE(published_at, created_at) DESC`
  ).all<{ slug: string; updated_at: string; published_at: string | null }>();

  const staticPaths = ['/', '/about', '/contact', '/privacy-policy'];
  const today = new Date().toISOString().slice(0, 10);

  const urls = [
    ...staticPaths.map(
      (p) => `  <url>
    <loc>${siteUrl}${p}</loc>
    <lastmod>${today}</lastmod>
  </url>`
    ),
    ...rows.results.map(
      (r) => `  <url>
    <loc>${siteUrl}/post/${encodeURIComponent(r.slug)}</loc>
    <lastmod>${(r.updated_at || r.published_at || today).slice(0, 10)}</lastmod>
  </url>`
    ),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.join('\n')}
</urlset>`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
};
