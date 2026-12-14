import type { PagesFunction } from '../types/cloudflare';
import { resolveWorkerSiteUrl } from './_lib/security';

export const onRequestGet: PagesFunction = async (context) => {
  const siteUrl = resolveWorkerSiteUrl(context.env, context.request);
  const body = `User-agent: *
Allow: /
Disallow: /admin
Disallow: /admin/
Disallow: /api/

Sitemap: ${siteUrl}/sitemap.xml
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
