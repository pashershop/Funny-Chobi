'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import AdminShell from '@/components/admin/AdminShell';
import PostEditor from '@/components/admin/PostEditor';

export default function AdminNewPostPage() {
  return (
    <AdminShell
      title="Add New Post"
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
      <PostEditor />
    </AdminShell>
  );
}
