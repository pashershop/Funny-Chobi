import { headers } from 'next/headers';
import { getDb } from './db';
import { getCloudinaryConfig } from './cloudinary';
import type { EnvironmentStatus, SiteSettings } from './types';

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
  updated_at: new Date().toISOString(),
};

export function getSiteSettings(): SiteSettings {
  try {
    const db = getDb();
    const row = db.prepare('SELECT * FROM site_settings WHERE id = 1').get() as
      | SiteSettings
      | undefined;
    return row ?? DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function resolveSiteUrlFromRequest(request?: Request): string {
  const configured = (process.env.SITE_URL || process.env.APP_URL || '').trim();
  if (configured && configured !== 'MY_APP_URL') {
    return configured.replace(/\/+$/, '');
  }
  if (request) {
    try {
      const forwardedHost = request.headers.get('x-forwarded-host')?.split(',')[0].trim();
      const forwardedProto = request.headers.get('x-forwarded-proto')?.split(',')[0].trim();
      if (forwardedHost) {
        return `${forwardedProto || 'https'}://${forwardedHost}`;
      }
      return new URL(request.url).origin;
    } catch {
      return 'http://localhost:3000';
    }
  }
  return 'http://localhost:3000';
}

export async function getServerSiteUrl(): Promise<string> {
  const configured = (process.env.SITE_URL || process.env.APP_URL || '').trim();
  if (configured && configured !== 'MY_APP_URL') {
    return configured.replace(/\/+$/, '');
  }
  try {
    const hdrs = await headers();
    const host = hdrs.get('x-forwarded-host')?.split(',')[0].trim() || hdrs.get('host');
    const proto = hdrs.get('x-forwarded-proto')?.split(',')[0].trim() || 'https';
    if (host) {
      return `${proto}://${host}`;
    }
  } catch {
    // Fallback outside request context (e.g. static build)
  }
  return 'http://localhost:3000';
}

export function getEnvironmentStatus(request?: Request): EnvironmentStatus {
  const cloudinary = getCloudinaryConfig();
  const siteUrl = (process.env.SITE_URL || '').trim();
  const setupSecret = (process.env.ADMIN_SETUP_SECRET || '').trim();
  let dbConnected = false;
  try {
    getDb().prepare('SELECT 1').get();
    dbConnected = true;
  } catch {
    dbConnected = false;
  }

  return {
    databaseConnected: dbConnected,
    databaseMode: 'sqlite-preview',
    cloudinaryConfigured: Boolean(cloudinary),
    siteUrlConfigured: Boolean(siteUrl),
    siteUrlValue: resolveSiteUrlFromRequest(request),
    adminSetupSecretConfigured: Boolean(setupSecret),
  };
}
