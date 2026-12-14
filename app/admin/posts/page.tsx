'use client';

import Link from 'next/link';
import {
  Check,
  Copy,
  ExternalLink,
  FilePlus2,
  Search,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAdmin } from '@/components/admin/AdminContext';
import AdminShell from '@/components/admin/AdminShell';
import { getOptimizedImageUrl } from '@/lib/image-url';
import type { Post } from '@/lib/types';

export default function AdminPostsPage() {
  const { authenticated, csrfToken } = useAdmin();
  const [posts, setPosts] = useState<Post[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadPosts = useCallback(async () => {
    if (!authenticated) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        q: searchQuery.trim(),
        limit: '50',
      });
      const res = await fetch(`/api/admin/posts?${params.toString()}`, {
        cache: 'no-store',
      });
      if (!res.ok) throw new Error('Could not load posts.');
      const data = (await res.json()) as { posts: Post[]; total: number };
      setPosts(data.posts);
      setTotal(data.total);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch posts.');
    } finally {
      setLoading(false);
    }
  }, [authenticated, statusFilter, searchQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPosts();
    }, 150);
    return () => clearTimeout(timer);
  }, [loadPosts]);

  async function handleToggleStatus(post: Post) {
    if (!csrfToken) return;
    const nextStatus = post.status === 'published' ? 'draft' : 'published';
    setBusyId(post.id);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch(`/api/admin/posts/${post.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await res.json()) as { error?: string; post?: Post };
      if (!res.ok || !data.post) {
        throw new Error(data.error || 'Could not update post status.');
      }
      setPosts((prev) => prev.map((item) => (item.id === post.id ? data.post! : item)));
      setNotice(
        nextStatus === 'published'
          ? `"${post.title}" is now published.`
          : `"${post.title}" moved to drafts.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Status update failed.');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || !csrfToken) return;
    const target = deleteTarget;
    setBusyId(target.id);
    setError(null);
    setNotice(null);

    try {
      const res = await fetch(`/api/admin/posts/${target.id}`, {
        method: 'DELETE',
        headers: {
          'X-CSRF-Token': csrfToken,
        },
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || 'Could not delete post.');
      }
      setPosts((prev) => prev.filter((item) => item.id !== target.id));
      setTotal((prev) => Math.max(0, prev - 1));
      setDeleteTarget(null);
      setNotice(`Deleted "${target.title}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  }

  async function handleCopyLink(post: Post) {
    const url = `${window.location.origin}/post/${post.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(post.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard error
    }
  }

  return (
    <AdminShell
      title="Posts"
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
      <div className="space-y-6">
        {/* Search & Filter Toolbar */}
        <div className="flex flex-col gap-3 border border-neutral-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
              strokeWidth={1.75}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search posts by title or slug..."
              aria-label="Search posts by title"
              className="w-full border border-neutral-300 bg-white py-2 pl-9 pr-3 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Filter posts by status"
            className="flex items-center gap-1 bg-neutral-100 p-1"
          >
            {(['all', 'published', 'draft'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`min-h-9 px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  statusFilter === tab
                    ? 'bg-white text-neutral-950 shadow-xs'
                    : 'text-neutral-600 hover:text-neutral-950'
                }`}
              >
                {tab}
              </button>
            ))}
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

        {/* Posts Table / List */}
        <div className="border border-neutral-200 bg-white">
          <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3 text-xs text-neutral-500">
            <span>All drawings</span>
            <span className="font-mono tabular-nums">{total} total</span>
          </div>

          {loading ? (
            <div className="divide-y divide-neutral-100 p-5">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="flex items-center gap-4 py-3">
                  <div className="h-14 w-16 animate-pulse bg-neutral-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-56 animate-pulse bg-neutral-100" />
                    <div className="h-3 w-36 animate-pulse bg-neutral-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <p className="text-sm font-semibold text-neutral-900">No matching posts</p>
              <p className="mt-1 text-xs text-neutral-500">
                Try adjusting your search or filter, or upload a new drawing.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200">
              {posts.map((post) => {
                const thumb = getOptimizedImageUrl(post.image_url, { width: 240 });
                const isBusy = busyId === post.id;

                return (
                  <div
                    key={post.id}
                    className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="h-14 w-16 shrink-0 overflow-hidden border border-neutral-200 bg-neutral-50">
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
                        <p className="mt-0.5 truncate font-mono text-[11px] text-neutral-500">
                          /post/{post.slug}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-neutral-500">
                          <span className="font-semibold text-neutral-900">
                            {post.status === 'published' ? 'Published' : 'Draft'}
                          </span>
                          <span aria-hidden="true">&middot;</span>
                          <span className="font-mono tabular-nums">
                            {post.view_count} views
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {post.status === 'published' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleCopyLink(post)}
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
                            aria-label={`View ${post.title}`}
                            className="inline-flex min-h-9 items-center justify-center border border-neutral-300 bg-white px-2.5 py-1.5 text-neutral-700 hover:border-neutral-950 hover:text-neutral-950"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggleStatus(post)}
                        className="inline-flex min-h-9 items-center border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:border-neutral-950 disabled:opacity-50"
                      >
                        {post.status === 'published' ? 'Unpublish' : 'Publish'}
                      </button>

                      <Link
                        href={`/admin/posts/${post.id}`}
                        className="inline-flex min-h-9 items-center border border-neutral-950 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-950 hover:bg-neutral-950 hover:text-white"
                      >
                        Edit
                      </Link>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setDeleteTarget(post)}
                        aria-label={`Delete ${post.title}`}
                        className="inline-flex min-h-9 items-center justify-center border border-neutral-300 bg-white px-2.5 py-1.5 text-neutral-600 hover:border-red-600 hover:text-red-700 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-md border border-neutral-200 bg-white p-6">
            <h2 id="delete-dialog-title" className="text-lg font-bold text-neutral-950">
              Delete this drawing?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">
              Are you sure you want to permanently delete{' '}
              <span className="font-semibold text-neutral-950">
                &ldquo;{deleteTarget.title}&rdquo;
              </span>
              ? Its shareable URL will stop working immediately.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={busyId === deleteTarget.id}
                className="min-h-10 border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:border-neutral-950"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={busyId === deleteTarget.id}
                className="min-h-10 border border-red-700 bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50"
              >
                {busyId === deleteTarget.id ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
