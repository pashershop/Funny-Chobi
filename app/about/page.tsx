import type { Metadata } from 'next';
import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getSiteSettings } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'About',
  description: 'Learn about Funny Chobi — original funny drawings, witty illustrations, and everyday smiles.',
};

export default function AboutPage() {
  const settings = getSiteSettings();

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-950">
      <SiteHeader logoText={settings.logo_text} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-12 sm:px-6 sm:pt-16">
        <p className="text-xs font-medium uppercase tracking-widest text-neutral-500">
          About
        </p>
        <h1 className="mt-3 text-balance text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
          {settings.site_name}
        </h1>
        <p className="mt-2 text-base font-medium text-neutral-500">{settings.tagline}</p>

        <div className="mt-8 space-y-6 border-t border-neutral-200 pt-8 text-base leading-relaxed text-neutral-700">
          <p>{settings.about_intro}</p>

          <p>
            Every drawing in this gallery is published directly with its own clean,
            permanent link so readers from Facebook comments and social feeds can view
            the full picture without popups, visual clutter, or distractions.
          </p>

          <div className="grid gap-6 border-t border-neutral-200 pt-8 sm:grid-cols-2">
            <div>
              <h2 className="text-sm font-semibold text-neutral-950">Original Craft</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Hand-drawn cartoons and relatable moments in both English and Bengali,
                built for crisp viewing on mobile screens first.
              </p>
            </div>
            <div>
              <h2 className="text-sm font-semibold text-neutral-950">Share Freely</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-600">
                Every post includes high-resolution viewing, one-tap sharing, and direct
                download options for readers.
              </p>
            </div>
          </div>

          <div className="pt-4">
            <Link
              href="/"
              className="inline-flex min-h-11 items-center justify-center border border-neutral-950 bg-neutral-950 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
            >
              Explore the Gallery
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
