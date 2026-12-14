import type { Metadata } from 'next';
import { Mail, MapPin } from 'lucide-react';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getSiteSettings } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Get in touch with Funny Chobi for illustration inquiries, collaborations, or feedback.',
};

export default function ContactPage() {
  const settings = getSiteSettings();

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
            <p className="mt-3 text-sm text-neutral-600">
              Drawn and published from:
            </p>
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
