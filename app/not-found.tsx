import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getSiteSettings } from '@/lib/site';

export default function NotFoundPage() {
  const settings = getSiteSettings();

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
