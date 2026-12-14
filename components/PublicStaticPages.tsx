'use client';

import Link from 'next/link';
import { Mail, MapPin } from 'lucide-react';
import { useEffect, useState } from 'react';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import type { SiteSettings } from '@/lib/types';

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

function usePublicSettings() {
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SETTINGS);

  useEffect(() => {
    let active = true;
    fetch('/api/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { settings?: SiteSettings } | null) => {
        if (active && data?.settings) setSettings(data.settings);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return settings;
}

export function PublicAboutClient() {
  const settings = usePublicSettings();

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

export function PublicContactClient() {
  const settings = usePublicSettings();

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-950">
      <SiteHeader logoText={settings.logo_text} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-12 sm:px-6 sm:pt-16">
        <p className="text-xs font-medium uppercase tracking-widest text-neutral-500">
          Contact
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
          Get in touch
        </h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-neutral-600">
          Have a question about an original illustration, collaboration, or licensing?
          Reach out directly using the channels below.
        </p>

        <div className="mt-10 grid gap-6 border-t border-neutral-200 pt-8 sm:grid-cols-2">
          <div className="border border-neutral-200 bg-white p-6">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-neutral-950">
              <Mail className="h-4 w-4 text-neutral-600" strokeWidth={1.75} />
              <span>Email</span>
            </div>
            <p className="mt-3 text-sm text-neutral-600">
              Send feedback, inquiries, or comic requests directly:
            </p>
            <a
              href={`mailto:${settings.contact_email}`}
              className="mt-3 inline-block break-all text-sm font-semibold text-neutral-950 underline underline-offset-4"
            >
              {settings.contact_email}
            </a>
          </div>

          <div className="border border-neutral-200 bg-white p-6">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-neutral-950">
              <MapPin className="h-4 w-4 text-neutral-600" strokeWidth={1.75} />
              <span>Studio</span>
            </div>
            <p className="mt-3 text-sm text-neutral-600">Drawn and published from:</p>
            <p className="mt-3 text-sm font-semibold text-neutral-950">
              {settings.contact_location || 'Dhaka, Bangladesh'}
            </p>
          </div>
        </div>

        {(settings.facebook_url || settings.instagram_url || settings.twitter_url) && (
          <div className="mt-8 border border-neutral-200 bg-neutral-50 p-6">
            <h2 className="text-sm font-semibold text-neutral-950">Social Channels</h2>
            <div className="mt-3 flex flex-wrap gap-4 text-sm font-medium text-neutral-700">
              {settings.facebook_url && (
                <a
                  href={settings.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-neutral-950"
                >
                  Facebook Page
                </a>
              )}
              {settings.instagram_url && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-neutral-950"
                >
                  Instagram
                </a>
              )}
              {settings.twitter_url && (
                <a
                  href={settings.twitter_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline underline-offset-4 hover:text-neutral-950"
                >
                  X / Twitter
                </a>
              )}
            </div>
          </div>
        )}
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}

export function PublicPrivacyClient() {
  const settings = usePublicSettings();

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-950">
      <SiteHeader logoText={settings.logo_text} />

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-12 sm:px-6 sm:pt-16">
        <p className="text-xs font-medium uppercase tracking-widest text-neutral-500">
          Legal
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          Effective for {settings.site_name}
        </p>

        <div className="mt-8 space-y-8 border-t border-neutral-200 pt-8 text-sm leading-relaxed text-neutral-700 sm:text-base">
          <section className="space-y-2">
            <h2 className="text-base font-semibold text-neutral-950">
              1. Public Browsing
            </h2>
            <p>
              Visitors can browse and view all published drawings on {settings.site_name}{' '}
              without creating an account or submitting personal details.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-neutral-950">
              2. Anonymous View Counting
            </h2>
            <p>
              To understand which drawings readers enjoy most, each post records a daily
              deduplicated view count using a one-way cryptographic hash of the request
              network signature. Raw IP addresses are never stored in our database.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-neutral-950">
              3. Cookies &amp; Authentication
            </h2>
            <p>
              Public visitors are not tracked with advertising cookies. Essential
              security cookies are used strictly for private administrator sign-in under
              the administrative portal.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-neutral-950">
              4. Image Hosting &amp; External Links
            </h2>
            <p>
              Gallery images may be delivered via Cloudinary&apos;s content delivery
              network for fast, optimized mobile loading. External social links open in
              new tabs and are governed by their respective platforms&apos; privacy
              policies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-semibold text-neutral-950">5. Contact</h2>
            <p>
              For privacy questions or removal requests, contact us at{' '}
              <a
                href={`mailto:${settings.contact_email}`}
                className="font-medium text-neutral-950 underline underline-offset-4"
              >
                {settings.contact_email}
              </a>
              .
            </p>
          </section>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}

export function PublicNotFoundClient() {
  const settings = usePublicSettings();

  return (
    <div className="flex min-h-screen flex-col bg-white text-neutral-950">
      <SiteHeader logoText={settings.logo_text} />

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-4 py-20 text-center sm:px-6">
        <p className="font-mono text-xs uppercase tracking-widest text-neutral-400">
          404
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-neutral-950 sm:text-4xl">
          Drawing not found
        </h1>
        <p className="mt-3 text-base text-neutral-600">
          The page or drawing you are looking for may have been moved, unpublished, or
          typed incorrectly.
        </p>
        <div className="mt-8">
          <Link
            href="/"
            className="inline-flex min-h-11 items-center justify-center border border-neutral-950 bg-neutral-950 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
          >
            Return to Gallery
          </Link>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
