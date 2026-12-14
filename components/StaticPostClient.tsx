'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import PostActions from '@/components/PostActions';
import SafeDrawingImage from '@/components/SafeDrawingImage';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getOptimizedImageUrl } from '@/lib/image-url';
import type { Post, SiteSettings } from '@/lib/types';

const FALLBACK_SETTINGS: SiteSettings = {
  id: 1,
  site_name: 'Funny Chobi',
  tagline: 'Funny drawings. Original pictures. Endless smiles.',
  logo_text: 'Funny Chobi',
  seo_title: 'Funny Chobi — Funny drawings. Original pictures. Endless smiles.',
  seo_description:
    'Explore original funny drawings, witty hand-drawn cartoons, and humorous illustrations on Funny Chobi.',
  facebook_url: '',
  instagram_url: '',
  twitter_url: '',
  contact_email: 'hello@funnychobi.com',
  contact_location: 'Dhaka, Bangladesh',
  about_intro:
    'Funny Chobi is an independent gallery of original hand-drawn cartoons, everyday observational humor, and clean black-and-white illustrations crafted to brighten your feed.',
  updated_at: '',
};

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

export default function StaticPostClient() {
  const pathname = usePathname();
  const slugMatch = pathname?.match(/^\/post\/([^/]+)\/?$/);
  const slug = slugMatch ? decodeURIComponent(slugMatch[1]) : '';

  const [post, setPost] = useState<Post | null>(null);
  const [related, setRelated] = useState<Post[]>([]);
  const [settings, setSettings] = useState<SiteSettings>(FALLBACK_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [notFoundState, setNotFoundState] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { settings?: SiteSettings } | null) => {
        if (active && data?.settings) setSettings(data.settings);
      })
      .catch(() => {});

    if (!slug) {
      return () => {
        active = false;
      };
    }

    fetch(`/api/posts/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Not found');
        return res.json() as Promise<{ post: Post; related: Post[] }>;
      })
      .then((data) => {
        if (!active) return;
        setPost(data.post);
        setRelated(data.related || []);
        setNotFoundState(false);
        document.title = `${data.post.title} — ${FALLBACK_SETTINGS.site_name}`;
      })
      .catch(() => {
        if (active) setNotFoundState(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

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

        {loading && slug ? (
          <div className="space-y-6">
            <div className="aspect-[4/3] w-full animate-pulse border border-neutral-200 bg-neutral-100" />
            <div className="mx-auto max-w-2xl space-y-3">
              <div className="h-7 w-3/4 animate-pulse bg-neutral-100" />
              <div className="h-4 w-full animate-pulse bg-neutral-100" />
              <div className="h-4 w-2/3 animate-pulse bg-neutral-100" />
            </div>
          </div>
        ) : notFoundState || !post ? (
          <div className="border border-neutral-200 bg-neutral-50 px-6 py-16 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-neutral-400">
              404
            </p>
            <h1 className="mt-2 text-2xl font-bold text-neutral-950">
              Drawing not found
            </h1>
            <p className="mt-2 text-sm text-neutral-600">
              This drawing may have been removed or unpublished.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex min-h-10 items-center border border-neutral-950 bg-neutral-950 px-5 py-2 text-xs font-semibold text-white"
            >
              Return to Gallery
            </Link>
          </div>
        ) : (
          <>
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
                    publishedLabel={formatDate(post.published_at || post.created_at)}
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
          </>
        )}
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
