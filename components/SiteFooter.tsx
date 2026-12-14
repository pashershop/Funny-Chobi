import Link from 'next/link';
import type { SiteSettings } from '@/lib/types';

interface SiteFooterProps {
  settings: SiteSettings;
}

export default function SiteFooter({ settings }: SiteFooterProps) {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-20 border-t border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-neutral-950">{settings.site_name}</p>
          <p className="text-xs text-neutral-500">{settings.tagline}</p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-neutral-600"
        >
          <Link
            href="/about"
            className="whitespace-nowrap transition-colors hover:text-neutral-950 hover:underline hover:underline-offset-4"
          >
            About
          </Link>
          <Link
            href="/contact"
            className="whitespace-nowrap transition-colors hover:text-neutral-950 hover:underline hover:underline-offset-4"
          >
            Contact
          </Link>
          <Link
            href="/privacy-policy"
            className="whitespace-nowrap transition-colors hover:text-neutral-950 hover:underline hover:underline-offset-4"
          >
            Privacy Policy
          </Link>
          {settings.facebook_url && (
            <a
              href={settings.facebook_url}
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap transition-colors hover:text-neutral-950 hover:underline hover:underline-offset-4"
            >
              Facebook
            </a>
          )}
          {settings.instagram_url && (
            <a
              href={settings.instagram_url}
              target="_blank"
              rel="noopener noreferrer"
              className="whitespace-nowrap transition-colors hover:text-neutral-950 hover:underline hover:underline-offset-4"
            >
              Instagram
            </a>
          )}
        </nav>

        <p className="text-xs text-neutral-500">
          &copy; {currentYear} {settings.site_name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
