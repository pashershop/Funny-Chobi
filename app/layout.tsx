import type { Metadata } from 'next';
import { getServerSiteUrl, getSiteSettings } from '@/lib/site';
import './globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const settings = getSiteSettings();
  const siteUrl = await getServerSiteUrl();

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: settings.seo_title || `${settings.site_name} — ${settings.tagline}`,
      template: `%s — ${settings.site_name}`,
    },
    description: settings.seo_description,
    openGraph: {
      title: settings.seo_title,
      description: settings.seo_description,
      siteName: settings.site_name,
      type: 'website',
      url: siteUrl,
    },
    twitter: {
      card: 'summary_large_image',
      title: settings.seo_title,
      description: settings.seo_description,
    },
    alternates: {
      canonical: siteUrl,
    },
  };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500&family=Noto+Sans+Bengali:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap"
        />
      </head>
      <body className="min-h-screen bg-white text-neutral-950 antialiased selection:bg-neutral-900 selection:text-white">
        {children}
      </body>
    </html>
  );
}
