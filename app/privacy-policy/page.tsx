import type { Metadata } from 'next';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getSiteSettings } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'Privacy Policy for Funny Chobi explaining view counting, cookies, and data practices.',
};

export default function PrivacyPolicyPage() {
  const settings = getSiteSettings();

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
