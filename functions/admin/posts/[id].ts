import type { PagesFunction } from '../../../types/cloudflare';

export const onRequestGet: PagesFunction = async (context) => {
  const { request, env } = context;
  if (env.ASSETS) {
    const assetUrl = new URL('/admin/posts/edit.html', request.url).toString();
    const res = await env.ASSETS.fetch(assetUrl);
    if (res.ok) return res;
  }
  return context.next();
};
