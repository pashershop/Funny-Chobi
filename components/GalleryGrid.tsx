'use client';

import Link from 'next/link';
import { useState } from 'react';
import { getOptimizedImageUrl } from '@/lib/image-url';
import type { Post } from '@/lib/types';
import SafeDrawingImage from './SafeDrawingImage';

interface GalleryGridProps {
  initialPosts: Post[];
  initialHasMore: boolean;
  totalCount: number;
  pageSize?: number;
}

function formatShortDate(dateString: string | null): string {
  if (!dateString) return '';
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function GalleryGrid({
  initialPosts,
  initialHasMore,
  totalCount,
  pageSize = 12,
}: GalleryGridProps) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  async function handleLoadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setLoadError(null);
    const nextPage = page + 1;

    try {
      const res = await fetch(`/api/posts?page=${nextPage}&limit=${pageSize}`);
      if (!res.ok) {
        throw new Error('Could not load more drawings.');
      }
      const data = (await res.json()) as {
        posts: Post[];
        hasMore: boolean;
      };

      setPosts((prev) => {
        const existingIds = new Set(prev.map((p) => p.id));
        const uniqueNew = data.posts.filter((p) => !existingIds.has(p.id));
        return [...prev, ...uniqueNew];
      });
      setPage(nextPage);
      setHasMore(data.hasMore);
    } catch {
      setLoadError('Unable to load more drawings right now. Please try again.');
    } finally {
      setLoadingMore(false);
    }
  }

  if (posts.length === 0) {
    return (
      <div className="border border-neutral-200 bg-neutral-50 px-6 py-16 text-center">
        <p className="text-base font-semibold text-neutral-900">
          No drawings published yet
        </p>
        <p className="mx-auto mt-2 max-w-md text-sm text-neutral-600">
          New original cartoons and funny illustrations will appear here as soon as they
          are published.
        </p>
      </div>
    );
  }

  return (
    <section aria-label="Funny drawings gallery" className="space-y-10">
      <div className="flex items-center justify-between border-b border-neutral-200 pb-3 text-xs text-neutral-500">
        <span>Latest published drawings</span>
        <span className="font-mono tabular-nums">
          {posts.length} of {totalCount}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {posts.map((post, index) => {
          const thumbUrl = getOptimizedImageUrl(post.image_url, {
            width: 800,
            quality: 'auto',
            format: 'auto',
          });
          const displayDate = formatShortDate(post.published_at || post.created_at);

          return (
            <Link
              key={post.id}
              href={`/post/${post.slug}`}
              className="group flex flex-col overflow-hidden border border-neutral-200 bg-white transition-colors duration-150 hover:border-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-neutral-100 bg-neutral-50">
                <SafeDrawingImage
                  src={thumbUrl}
                  alt={post.alt_text || post.title}
                  fill
                  priority={index < 4}
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  className="object-contain p-2 transition-transform duration-200 group-hover:scale-[1.02]"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-3 sm:p-4">
                <div>
                  <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-neutral-950 sm:text-[15px]">
                    {post.title}
                  </h2>
                  {post.caption && (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-600">
                      {post.caption}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-neutral-400">
                  {displayDate && <span>{displayDate}</span>}
                  {displayDate && <span aria-hidden="true">&middot;</span>}
                  <span className="font-mono tabular-nums">
                    {post.view_count} views
                  </span>
                </div>
              </div>
            </Link>
          );
        })}

        {loadingMore &&
          Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={`skeleton-${idx}`}
              aria-hidden="true"
              className="flex flex-col border border-neutral-200 bg-white"
            >
              <div className="aspect-[4/3] w-full animate-pulse bg-neutral-100" />
              <div className="space-y-2 p-3 sm:p-4">
                <div className="h-4 w-4/5 animate-pulse bg-neutral-100" />
                <div className="h-3 w-full animate-pulse bg-neutral-100" />
                <div className="h-3 w-2/3 animate-pulse bg-neutral-100" />
              </div>
            </div>
          ))}
      </div>

      {loadError && (
        <p role="alert" className="text-center text-xs font-medium text-red-700">
          {loadError}
        </p>
      )}

      {hasMore && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={handleLoadMore}
            disabled={loadingMore}
            className="inline-flex min-h-11 items-center justify-center border border-neutral-950 bg-white px-7 py-2.5 text-sm font-semibold text-neutral-950 transition-colors hover:bg-neutral-950 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loadingMore ? 'Loading drawings...' : 'Load More Drawings'}
          </button>
        </div>
      )}
    </section>
  );
}
