import GalleryGrid from '@/components/GalleryGrid';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getDb } from '@/lib/db';
import { getServerSiteUrl, getSiteSettings } from '@/lib/site';
import type { Post } from '@/lib/types';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 12;

export default async function HomePage() {
  const settings = getSiteSettings();
  const siteUrl = await getServerSiteUrl();
  const db = getDb();

  const totalRow = db
    .prepare("SELECT COUNT(*) as total FROM posts WHERE status = 'published'")
    .get() as { total: number } | undefined;
  const total = Number(totalRow?.total ?? 0);

  const initialPosts = db
    .prepare(
      `SELECT id, title, slug, caption, alt_text, image_url, cloudinary_public_id,
              width, height, format, status, view_count, created_at, updated_at, published_at
       FROM posts
       WHERE status = 'published'
       ORDER BY COALESCE(published_at, created_at) DESC, id DESC
       LIMIT ?`
    )
    .all(PAGE_SIZE) as unknown as Post[];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: settings.site_name,
    description: settings.seo_description,
    url: siteUrl,
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-950">
      <SiteHeader logoText={settings.logo_text} />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-10 sm:px-6 sm:pt-14">
        <section className="mb-10 max-w-2xl sm:mb-14">
          <p className="text-xs font-medium uppercase tracking-widest text-neutral-500">
            {settings.tagline}
          </p>
          <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
            Original funny drawings &amp; visual humor
          </h1>
          <p className="mt-3 text-base leading-relaxed text-neutral-600">
            {settings.about_intro}
          </p>
        </section>

        <GalleryGrid
          initialPosts={initialPosts}
          initialHasMore={initialPosts.length < total}
          totalCount={total}
          pageSize={PAGE_SIZE}
        />
      </main>

      <SiteFooter settings={settings} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </div>
  );
}
