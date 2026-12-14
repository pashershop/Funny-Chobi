'use client';

import { Check, Copy, Download, Eye, Share2 } from 'lucide-react';
import { useEffect, useState } from 'react';

interface PostActionsProps {
  slug: string;
  title: string;
  imageUrl: string;
  initialViewCount: number;
  publishedLabel: string;
}

export default function PostActions({
  slug,
  title,
  imageUrl,
  initialViewCount,
  publishedLabel,
}: PostActionsProps) {
  const [viewCount, setViewCount] = useState(initialViewCount);
  const [copied, setCopied] = useState(false);
  const [shareFeedback, setShareFeedback] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/posts/${encodeURIComponent(slug)}/view`, {
      method: 'POST',
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { viewCount?: number } | null) => {
        if (active && data && typeof data.viewCount === 'number') {
          setViewCount(data.viewCount);
        }
      })
      .catch(() => {
        // Ignore view tracking network errors silently
      });
    return () => {
      active = false;
    };
  }, [slug]);

  function getShareUrl(): string {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/post/${slug}`;
    }
    return `/post/${slug}`;
  }

  async function handleCopyLink() {
    const url = getShareUrl();
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setShareFeedback('Link copied to clipboard.');
      setTimeout(() => {
        setCopied(false);
        setShareFeedback(null);
      }, 2400);
    } catch {
      setShareFeedback('Copy failed. Please copy the URL from your address bar.');
    }
  }

  async function handleShare() {
    const url = getShareUrl();
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: `${title} — Funny Chobi`,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }
    await handleCopyLink();
  }

  async function handleDownload() {
    if (downloading) return;
    setDownloading(true);
    try {
      const response = await fetch(imageUrl);
      if (!response.ok) throw new Error('Download failed');
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const extMatch = imageUrl.split('?')[0].match(/\.([a-zA-Z0-9]+)$/);
      const ext = extMatch ? extMatch[1] : 'jpg';
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = `${slug}.${ext}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);
    } catch {
      // Direct fallback download
      const anchor = document.createElement('a');
      anchor.href = imageUrl;
      anchor.download = `${slug}.jpg`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
        {publishedLabel && <span>Published {publishedLabel}</span>}
        {publishedLabel && <span aria-hidden="true">&middot;</span>}
        <span className="inline-flex items-center gap-1.5 font-mono tabular-nums">
          <Eye className="h-3.5 w-3.5 text-neutral-400" strokeWidth={1.75} />
          {viewCount.toLocaleString()} views
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5 pt-1">
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex min-h-11 items-center gap-2 border border-neutral-950 bg-neutral-950 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800"
        >
          <Share2 className="h-4 w-4" strokeWidth={1.75} />
          <span>Share</span>
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex min-h-11 items-center gap-2 border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-900 transition-colors hover:border-neutral-950"
        >
          {copied ? (
            <Check className="h-4 w-4 text-neutral-950" strokeWidth={2} />
          ) : (
            <Copy className="h-4 w-4 text-neutral-600" strokeWidth={1.75} />
          )}
          <span>{copied ? 'Copied' : 'Copy Link'}</span>
        </button>

        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="inline-flex min-h-11 items-center gap-2 border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-900 transition-colors hover:border-neutral-950 disabled:opacity-50"
        >
          <Download className="h-4 w-4 text-neutral-600" strokeWidth={1.75} />
          <span>{downloading ? 'Saving...' : 'Download'}</span>
        </button>
      </div>

      {shareFeedback && (
        <p role="status" className="text-xs font-medium text-neutral-700">
          {shareFeedback}
        </p>
      )}
    </div>
  );
}
