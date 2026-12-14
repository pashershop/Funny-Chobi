'use client';

import { useEffect, useState } from 'react';
import { useAdmin } from '@/components/admin/AdminContext';
import AdminShell from '@/components/admin/AdminShell';
import type { SiteSettings } from '@/lib/types';

export default function AdminSettingsPage() {
  const { authenticated, csrfToken } = useAdmin();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    site_name: '',
    tagline: '',
    logo_text: '',
    seo_title: '',
    seo_description: '',
    facebook_url: '',
    instagram_url: '',
    twitter_url: '',
    contact_email: '',
    contact_location: '',
    about_intro: '',
  });

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    fetch('/api/admin/settings', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error('Could not load settings.');
        return res.json() as Promise<{ settings: SiteSettings }>;
      })
      .then((data) => {
        if (active && data.settings) {
          setForm({
            site_name: data.settings.site_name,
            tagline: data.settings.tagline,
            logo_text: data.settings.logo_text,
            seo_title: data.settings.seo_title,
            seo_description: data.settings.seo_description,
            facebook_url: data.settings.facebook_url,
            instagram_url: data.settings.instagram_url,
            twitter_url: data.settings.twitter_url,
            contact_email: data.settings.contact_email,
            contact_location: data.settings.contact_location,
            about_intro: data.settings.about_intro,
          });
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load settings.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authenticated]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!csrfToken) return;
    setSaving(true);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { error?: string; settings?: SiteSettings };
      if (!res.ok || !data.settings) {
        throw new Error(data.error || 'Could not save settings.');
      }
      setNotice('Website settings saved and applied across the public gallery.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  function updateField(key: keyof typeof form, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <AdminShell title="Website Settings">
      {loading ? (
        <div className="space-y-4 border border-neutral-200 bg-white p-6">
          <div className="h-5 w-40 animate-pulse bg-neutral-100" />
          <div className="h-10 w-full animate-pulse bg-neutral-100" />
          <div className="h-10 w-full animate-pulse bg-neutral-100" />
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-5 border border-neutral-200 bg-white p-5 sm:p-6">
            <h2 className="border-b border-neutral-200 pb-3 text-sm font-semibold text-neutral-950">
              Brand Identity
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="site-name"
                  className="block text-xs font-semibold text-neutral-800"
                >
                  Website Name
                </label>
                <input
                  id="site-name"
                  type="text"
                  required
                  value={form.site_name}
                  onChange={(e) => updateField('site_name', e.target.value)}
                  className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="logo-text"
                  className="block text-xs font-semibold text-neutral-800"
                >
                  Logo Text
                </label>
                <input
                  id="logo-text"
                  type="text"
                  required
                  value={form.logo_text}
                  onChange={(e) => updateField('logo_text', e.target.value)}
                  className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label htmlFor="tagline" className="block text-xs font-semibold text-neutral-800">
                Tagline
              </label>
              <input
                id="tagline"
                type="text"
                value={form.tagline}
                onChange={(e) => updateField('tagline', e.target.value)}
                className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="about-intro"
                className="block text-xs font-semibold text-neutral-800"
              >
                Introduction &amp; About Copy
              </label>
              <textarea
                id="about-intro"
                rows={3}
                value={form.about_intro}
                onChange={(e) => updateField('about_intro', e.target.value)}
                className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-neutral-950 focus:border-neutral-950 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-5 border border-neutral-200 bg-white p-5 sm:p-6">
            <h2 className="border-b border-neutral-200 pb-3 text-sm font-semibold text-neutral-950">
              SEO Defaults
            </h2>

            <div>
              <label htmlFor="seo-title" className="block text-xs font-semibold text-neutral-800">
                Default SEO Title
              </label>
              <input
                id="seo-title"
                type="text"
                value={form.seo_title}
                onChange={(e) => updateField('seo_title', e.target.value)}
                className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="seo-description"
                className="block text-xs font-semibold text-neutral-800"
              >
                Default Meta Description
              </label>
              <textarea
                id="seo-description"
                rows={2}
                value={form.seo_description}
                onChange={(e) => updateField('seo_description', e.target.value)}
                className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-5 border border-neutral-200 bg-white p-5 sm:p-6">
            <h2 className="border-b border-neutral-200 pb-3 text-sm font-semibold text-neutral-950">
              Social Links &amp; Contact Information
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="contact-email"
                  className="block text-xs font-semibold text-neutral-800"
                >
                  Contact Email
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={form.contact_email}
                  onChange={(e) => updateField('contact_email', e.target.value)}
                  className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-location"
                  className="block text-xs font-semibold text-neutral-800"
                >
                  Location
                </label>
                <input
                  id="contact-location"
                  type="text"
                  value={form.contact_location}
                  onChange={(e) => updateField('contact_location', e.target.value)}
                  className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 focus:border-neutral-950 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="facebook-url"
                  className="block text-xs font-semibold text-neutral-800"
                >
                  Facebook Page URL
                </label>
                <input
                  id="facebook-url"
                  type="url"
                  value={form.facebook_url}
                  onChange={(e) => updateField('facebook_url', e.target.value)}
                  placeholder="https://facebook.com/..."
                  className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="instagram-url"
                  className="block text-xs font-semibold text-neutral-800"
                >
                  Instagram URL
                </label>
                <input
                  id="instagram-url"
                  type="url"
                  value={form.instagram_url}
                  onChange={(e) => updateField('instagram_url', e.target.value)}
                  placeholder="https://instagram.com/..."
                  className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="twitter-url"
                  className="block text-xs font-semibold text-neutral-800"
                >
                  X / Twitter URL
                </label>
                <input
                  id="twitter-url"
                  type="url"
                  value={form.twitter_url}
                  onChange={(e) => updateField('twitter_url', e.target.value)}
                  placeholder="https://x.com/..."
                  className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </p>
          )}
          {notice && (
            <p role="status" className="border border-neutral-300 bg-white px-4 py-3 text-xs font-medium text-neutral-900">
              {notice}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-11 items-center justify-center border border-neutral-950 bg-neutral-950 px-7 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
            >
              {saving ? 'Saving Settings...' : 'Save Settings'}
            </button>
          </div>
        </form>
      )}
    </AdminShell>
  );
}
