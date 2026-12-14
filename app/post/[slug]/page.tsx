import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import PostActions from '@/components/PostActions';
import SafeDrawingImage from '@/components/SafeDrawingImage';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getDb } from '@/lib/db';
import { getOptimizedImageUrl } from '@/lib/image-url';
import { getServerSiteUrl, getSiteSettings } from '@/lib/site';
import type { Post } from '@/lib/types';

export const dynamic = 'force-dynamic';

function getPublishedPostBySlug(slug: string): Post | null {
  const db = getDb();
  const post = db
    .prepare(
      `SELECT id, title, slug, caption, alt_text, image_url, cloudinary_public_id,
              width, height, format, status, view_count, created_at, updated_at, published_at
       FROM posts
       WHERE slug = ? AND status = 'published'
       LIMIT 1`
    )
    .get(slug) as Post | undefined;
  return post ?? null;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPublishedPostBySlug(slug);
  const settings = getSiteSettings();
  const siteUrl = await getServerSiteUrl();

  if (!post) {
    return {
      title: 'Drawing Not Found',
      description: 'The requested drawing could not be found.',
      robots: { index: false, follow: false },
    };
  }

  const canonicalUrl = `${siteUrl}/post/${post.slug}`;
  const rawOgUrl = getOptimizedImageUrl(post.image_url, {
    width: 1200,
    quality: 'auto',
    format: 'auto',
  });
  const absoluteImageUrl = rawOgUrl.startsWith('http')
    ? rawOgUrl
    : `${siteUrl}${rawOgUrl.startsWith('/') ? '' : '/'}${rawOgUrl}`;

  const description =
    post.caption.trim() ||
    `${post.title} — Original funny drawing on ${settings.site_name}.`;

  return {
    title: post.title,
    description: description.slice(0, 160),
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      type: 'article',
      title: `${post.title} — ${settings.site_name}`,
      description: description.slice(0, 200),
      url: canonicalUrl,
      siteName: settings.site_name,
      publishedTime: post.published_at || post.created_at,
      images: [
        {
          url: absoluteImageUrl,
          width: post.width > 0 ? post.width : 1200,
          height: post.height > 0 ? post.height : 900,
          alt: post.alt_text || post.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${post.title} — ${settings.site_name}`,
      description: description.slice(0, 200),
      images: [absoluteImageUrl],
    },
  };
}

function formatDate(dateString: string | null): string {
  if (!dateString) return '';
  const d = new Date(dateString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export default async function SinglePostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPublishedPostBySlug(slug);
  if (!post) {
    notFound();
  }

  const settings = getSiteSettings();
  const siteUrl = await getServerSiteUrl();
  const db = getDb();

  const related = db
    .prepare(
      `SELECT id, title, slug, caption, alt_text, image_url, cloudinary_public_id,
              width, height, format, status, view_count, created_at, updated_at, published_at
       FROM posts
       WHERE status = 'published' AND id != ?
       ORDER BY COALESCE(published_at, created_at) DESC, id DESC
       LIMIT 4`
    )
    .all(post.id) as unknown as Post[];

  const publishedLabel = formatDate(post.published_at || post.created_at);
  const absoluteImageUrl = post.image_url.startsWith('http')
    ? post.image_url
    : `${siteUrl}${post.image_url.startsWith('/') ? '' : '/'}${post.image_url}`;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'VisualArtwork',
    name: post.title,
    description: post.caption || post.alt_text || post.title,
    image: absoluteImageUrl,
    url: `${siteUrl}/post/${post.slug}`,
    datePublished: post.published_at || post.created_at,
    publisher: {
      '@type': 'Organization',
      name: settings.site_name,
      url: siteUrl,
    },
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-950">
      <SiteHeader logoText={settings.logo_text} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-8 sm:px-6 sm:pt-12">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-neutral-600 transition-colors hover:text-neutral-950"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
            <span>Back to all drawings</span>
          </Link>
        </div>

        <article className="space-y-8">
          <div className="flex justify-center overflow-hidden border border-neutral-200 bg-neutral-50 p-2 sm:p-5">
            <SafeDrawingImage
              src={post.image_url}
              alt={post.alt_text || post.title}
              width={post.width > 0 ? post.width : 1200}
              height={post.height > 0 ? post.height : 900}
              priority
              sizes="(max-width: 768px) 100vw, 960px"
              className="max-h-[82vh] w-auto max-w-full bg-white object-contain"
            />
          </div>

          <div className="mx-auto max-w-2xl space-y-5">
            <h1 className="text-balance text-2xl font-bold leading-tight tracking-tight text-neutral-950 sm:text-3xl">
              {post.title}
            </h1>

            {post.caption && (
              <p className="whitespace-pre-line text-base leading-relaxed text-neutral-700">
                {post.caption}
              </p>
            )}

            <div className="border-t border-neutral-200 pt-5">
              <PostActions
                slug={post.slug}
                title={post.title}
                imageUrl={post.image_url}
                initialViewCount={post.view_count}
                publishedLabel={publishedLabel}
              />
            </div>
          </div>
        </article>

        {related.length > 0 && (
          <section
            aria-label="Related drawings"
            className="mt-16 border-t border-neutral-200 pt-10"
          >
            <div className="mb-6 flex items-center justify-between">
              <h2 className="text-lg font-semibold tracking-tight text-neutral-950">
                More from {settings.site_name}
              </h2>
              <Link
                href="/"
                className="text-xs font-medium text-neutral-600 hover:text-neutral-950 hover:underline hover:underline-offset-4"
              >
                View all
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-4">
              {related.map((item) => {
                const thumbUrl = getOptimizedImageUrl(item.image_url, {
                  width: 600,
                  quality: 'auto',
                  format: 'auto',
                });
                return (
                  <Link
                    key={item.id}
                    href={`/post/${item.slug}`}
                    className="group flex flex-col overflow-hidden border border-neutral-200 bg-white transition-colors hover:border-neutral-950"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-neutral-100 bg-neutral-50">
                      <SafeDrawingImage
                        src={thumbUrl}
                        alt={item.alt_text || item.title}
                        fill
                        sizes="(max-width: 640px) 50vw, 25vw"
                        className="object-contain p-2 transition-transform duration-200 group-hover:scale-[1.02]"
                      />
                    </div>
                    <div className="p-3">
                      <h3 className="line-clamp-2 text-xs font-semibold leading-snug text-neutral-950 sm:text-sm">
                        {item.title}
                      </h3>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}
      </main>

      <SiteFooter settings={settings} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    </div>
  );
}
