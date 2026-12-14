'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAdmin } from '@/components/admin/AdminContext';
import AdminShell from '@/components/admin/AdminShell';
import PostEditor from '@/components/admin/PostEditor';
import type { Post } from '@/lib/types';

export default function AdminEditPostClient({ explicitId }: { explicitId?: string }) {
  const pathname = usePathname();
  const idMatch = pathname?.match(/^\/admin\/posts\/(\d+)\/?$/);
  const postId = explicitId || (idMatch ? idMatch[1] : '');

  const { authenticated } = useAdmin();
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authenticated || !postId) return;
    let active = true;
    fetch(`/api/admin/posts/${encodeURIComponent(postId)}`, {
      cache: 'no-store',
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Post not found.');
        return res.json() as Promise<{ post: Post }>;
      })
      .then((data) => {
        if (active) {
          setPost(data.post);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load post.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authenticated, postId]);

  return (
    <AdminShell
      title={post ? `Edit: ${post.title}` : 'Edit Post'}
      action={
        <Link
          href="/admin/posts"
          className="inline-flex min-h-10 items-center gap-1.5 border border-neutral-300 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 hover:border-neutral-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Posts</span>
        </Link>
      }
    >
      {loading ? (
        <div className="space-y-4 border border-neutral-200 bg-white p-6">
          <div className="h-6 w-48 animate-pulse bg-neutral-100" />
          <div className="h-48 w-full animate-pulse bg-neutral-100" />
        </div>
      ) : error || !post ? (
        <div className="border border-red-200 bg-red-50 p-6 text-sm text-red-700">
          {error || 'Post could not be loaded.'}
        </div>
      ) : (
        <PostEditor existingPost={post} />
      )}
    </AdminShell>
  );
}
