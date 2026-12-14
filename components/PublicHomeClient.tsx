'use client';

import { useEffect, useState } from 'react';
import GalleryGrid from '@/components/GalleryGrid';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import type { Post, SiteSettings } from '@/lib/types';

const DEFAULT_SETTINGS: SiteSettings = {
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

const PAGE_SIZE = 12;

export default function PublicHomeClient() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    let active = true;

    fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { settings?: SiteSettings } | null) => {
        if (active && d?.settings) {
          setSettings(d.settings);
          if (d.settings.seo_title) {
            document.title = d.settings.seo_title;
          }
        }
      })
      .catch(() => {});

    fetch(`/api/posts?page=1&limit=${PAGE_SIZE}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { posts?: Post[]; total?: number; hasMore?: boolean } | null) => {
        if (!active) return;
        setPosts(d?.posts ?? []);
        setTotal(Number(d?.total ?? 0));
        setHasMore(Boolean(d?.hasMore));
      })
      .catch(() => {
        if (active) setPosts([]);
      });

    return () => {
      active = false;
    };
  }, []);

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

        {posts === null ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                aria-hidden="true"
                className="flex flex-col border border-neutral-200 bg-white"
              >
                <div className="aspect-[4/3] w-full animate-pulse bg-neutral-100" />
                <div className="space-y-2 p-3 sm:p-4">
                  <div className="h-4 w-4/5 animate-pulse bg-neutral-100" />
                  <div className="h-3 w-full animate-pulse bg-neutral-100" />
                  <div className="h-3 w-2/3 animate-pulse bg-neutral-100" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <GalleryGrid
            initialPosts={posts}
            initialHasMore={hasMore}
            totalCount={total}
            pageSize={PAGE_SIZE}
          />
        )}
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
