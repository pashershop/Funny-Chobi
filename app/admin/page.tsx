'use client';

import Link from 'next/link';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FilePlus2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAdmin } from '@/components/admin/AdminContext';
import AdminShell from '@/components/admin/AdminShell';
import { getOptimizedImageUrl } from '@/lib/image-url';
import type { DashboardStats, EnvironmentStatus } from '@/lib/types';

export default function AdminDashboardPage() {
  const { authenticated } = useAdmin();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [envStatus, setEnvStatus] = useState<EnvironmentStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    if (!authenticated) return;
    let active = true;
    fetch('/api/admin/stats', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to load dashboard statistics.');
        return res.json() as Promise<{
          stats: DashboardStats;
          envStatus: EnvironmentStatus;
        }>;
      })
      .then((data) => {
        if (active) {
          setStats(data.stats);
          setEnvStatus(data.envStatus);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load stats.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authenticated]);

  async function handleCopyLink(postId: number, slug: string) {
    const url = `${window.location.origin}/post/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(postId);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  }

  return (
    <AdminShell
      title="Dashboard"
      action={
        <Link
          href="/admin/posts/new"
          className="inline-flex min-h-10 items-center gap-2 border border-neutral-950 bg-neutral-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800"
        >
          <FilePlus2 className="h-4 w-4" strokeWidth={1.75} />
          <span>Add New Post</span>
        </Link>
      }
    >
      <div className="space-y-8">
        {error && (
          <div className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* KPI Grid */}
        <section aria-label="Gallery overview statistics">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="border border-neutral-200 bg-white p-5">
              <p className="text-xs font-medium text-neutral-500">Published Posts</p>
              {loading ? (
                <div className="mt-2 h-8 w-16 animate-pulse bg-neutral-100" />
              ) : (
                <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-neutral-950">
                  {stats?.publishedCount ?? 0}
                </p>
              )}
            </div>

            <div className="border border-neutral-200 bg-white p-5">
              <p className="text-xs font-medium text-neutral-500">Drafts</p>
              {loading ? (
                <div className="mt-2 h-8 w-16 animate-pulse bg-neutral-100" />
              ) : (
                <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-neutral-950">
                  {stats?.draftCount ?? 0}
                </p>
              )}
            </div>

            <div className="border border-neutral-200 bg-white p-5">
              <p className="text-xs font-medium text-neutral-500">Total Image Views</p>
              {loading ? (
                <div className="mt-2 h-8 w-20 animate-pulse bg-neutral-100" />
              ) : (
                <p className="mt-2 font-mono text-3xl font-bold tabular-nums text-neutral-950">
                  {(stats?.totalViews ?? 0).toLocaleString()}
                </p>
              )}
            </div>
          </div>
        </section>

        {/* Recent Posts */}
        <section className="border border-neutral-200 bg-white">
          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
            <h2 className="text-sm font-semibold text-neutral-950">Recent Posts</h2>
            <Link
              href="/admin/posts"
              className="text-xs font-medium text-neutral-600 hover:text-neutral-950 hover:underline underline-offset-4"
            >
              Manage all posts
            </Link>
          </div>

          {loading ? (
            <div className="divide-y divide-neutral-100 p-5">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-4 py-3">
                  <div className="h-12 w-16 animate-pulse bg-neutral-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-48 animate-pulse bg-neutral-100" />
                    <div className="h-3 w-32 animate-pulse bg-neutral-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : !stats || stats.recentPosts.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-neutral-900">No posts yet</p>
              <p className="mt-1 text-xs text-neutral-500">
                Publish your first drawing to generate a shareable link for Facebook.
              </p>
              <Link
                href="/admin/posts/new"
                className="mt-4 inline-flex min-h-10 items-center border border-neutral-950 bg-neutral-950 px-4 py-2 text-xs font-semibold text-white"
              >
                Create First Post
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200">
              {stats.recentPosts.map((post) => {
                const thumb = getOptimizedImageUrl(post.image_url, { width: 240 });
                return (
                  <div
                    key={post.id}
                    className="flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="h-12 w-16 shrink-0 overflow-hidden border border-neutral-200 bg-neutral-50">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={thumb}
                          alt={post.alt_text || post.title}
                          className="h-full w-full object-contain p-0.5"
                        />
                      </div>
                      <div className="min-w-0">
                        <Link
                          href={`/admin/posts/${post.id}`}
                          className="block truncate text-sm font-semibold text-neutral-950 hover:underline"
                        >
                          {post.title}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-neutral-500">
                          <span className="font-medium text-neutral-800">
                            {post.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                          <span aria-hidden="true">&middot;</span>
                          <span className="font-mono tabular-nums">
                            {post.view_count} views
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {post.status === 'published' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCopyLink(post.id, post.slug)}
                            className="inline-flex min-h-9 items-center gap-1.5 border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:border-neutral-950"
                          >
                            {copiedId === post.id ? (
                              <Check className="h-3.5 w-3.5" />
                            ) : (
                              <Copy className="h-3.5 w-3.5" />
                            )}
                            <span>{copiedId === post.id ? 'Copied' : 'Copy Link'}</span>
                          </button>
                          <Link
                            href={`/post/${post.slug}`}
                            target="_blank"
                            aria-label={`Open ${post.title}`}
                            className="inline-flex min-h-9 items-center justify-center border border-neutral-300 bg-white px-2.5 py-1.5 text-neutral-700 hover:border-neutral-950 hover:text-neutral-950"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </>
                      )}
                      <Link
                        href={`/admin/posts/${post.id}`}
                        className="inline-flex min-h-9 items-center border border-neutral-950 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-neutral-950 hover:text-white"
                      >
                        Edit
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Configuration Status Panel */}
        {envStatus && (
          <section className="border border-neutral-200 bg-white p-5">
            <h2 className="text-sm font-semibold text-neutral-950">
              Environment &amp; Deployment Status
            </h2>
            <p className="mt-1 text-xs text-neutral-500">
              Live readiness check for Cloudflare Pages, D1 database, Cloudinary storage,
              and security variables.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="flex items-start gap-3 border border-neutral-200 p-3.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-neutral-900" />
                <div>
                  <p className="text-xs font-semibold text-neutral-950">
                    Database Connected
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-600">
                    SQLite schema active. Run D1 migrations when deploying to Cloudflare
                    Pages.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border border-neutral-200 p-3.5">
                {envStatus.cloudinaryConfigured ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-neutral-900" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500" />
                )}
                <div>
                  <p className="text-xs font-semibold text-neutral-950">
                    {envStatus.cloudinaryConfigured
                      ? 'Cloudinary Signed Uploads Active'
                      : 'Cloudinary Credentials Not Set (Local Upload Active)'}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-600">
                    {envStatus.cloudinaryConfigured
                      ? 'Images upload directly to Cloudinary via backend-signed requests.'
                      : 'Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET for CDN delivery.'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border border-neutral-200 p-3.5">
                {envStatus.siteUrlConfigured ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-neutral-900" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-neutral-950">
                    {envStatus.siteUrlConfigured
                      ? 'SITE_URL Configured'
                      : 'SITE_URL Using Current Origin'}
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[11px] text-neutral-600">
                    {envStatus.siteUrlValue}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border border-neutral-200 p-3.5">
                {envStatus.adminSetupSecretConfigured ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-neutral-900" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500" />
                )}
                <div>
                  <p className="text-xs font-semibold text-neutral-950">
                    {envStatus.adminSetupSecretConfigured
                      ? 'ADMIN_SETUP_SECRET Configured'
                      : 'ADMIN_SETUP_SECRET Not Set'}
                  </p>
                  <p className="mt-0.5 text-xs text-neutral-600">
                    Set ADMIN_SETUP_SECRET in Cloudflare environment secrets before
                    initializing fresh D1 deployments.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}
      </div>
    </AdminShell>
  );
}
