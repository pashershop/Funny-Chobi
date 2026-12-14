'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Check,
  Copy,
  ExternalLink,
  ImagePlus,
  RefreshCw,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Post, PostStatus } from '@/lib/types';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES, slugify } from '@/lib/validation';
import { useAdmin } from './AdminContext';

interface PostEditorProps {
  existingPost?: Post;
}

export default function PostEditor({ existingPost }: PostEditorProps) {
  const router = useRouter();
  const { csrfToken } = useAdmin();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isEdit = Boolean(existingPost);

  const [title, setTitle] = useState(existingPost?.title ?? '');
  const [slug, setSlug] = useState(existingPost?.slug ?? '');
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(Boolean(existingPost));
  const [caption, setCaption] = useState(existingPost?.caption ?? '');
  const [altText, setAltText] = useState(existingPost?.alt_text ?? '');
  const [imageUrl, setImageUrl] = useState(existingPost?.image_url ?? '');
  const [publicId, setPublicId] = useState(existingPost?.cloudinary_public_id ?? '');
  const [width, setWidth] = useState(existingPost?.width ?? 0);
  const [height, setHeight] = useState(existingPost?.height ?? 0);
  const [format, setFormat] = useState(existingPost?.format ?? 'jpg');
  const [status, setStatus] = useState<PostStatus>(existingPost?.status ?? 'draft');

  const [localPreview, setLocalPreview] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [savedPost, setSavedPost] = useState<Post | null>(existingPost ?? null);
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    return () => {
      if (localPreview) {
        URL.revokeObjectURL(localPreview);
      }
    };
  }, [localPreview]);

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (!slugManuallyEdited) {
      setSlug(nextTitle.trim() ? slugify(nextTitle) : '');
    }
  }

  function handleSlugChange(nextSlug: string) {
    setSlugManuallyEdited(true);
    setSlug(
      nextSlug
        .toLowerCase()
        .replace(/[^a-z0-9-]/g, '-')
        .replace(/-+/g, '-')
    );
  }

  async function uploadFileToServerOrCloudinary(file: File) {
    if (
      !ALLOWED_IMAGE_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
      )
    ) {
      setUploadError('Unsupported format. Please select a JPG, PNG, WebP, or GIF image.');
      return;
    }
    if (file.size <= 0 || file.size > MAX_IMAGE_SIZE_BYTES) {
      setUploadError('Image is too large. Maximum allowed file size is 10 MB.');
      return;
    }

    if (!csrfToken) {
      setUploadError('Session expired. Please reload and sign in again.');
      return;
    }

    setSelectedFile(file);
    setUploadError(null);
    setUploading(true);
    setUploadProgress(5);

    const previewUrl = URL.createObjectURL(file);
    setLocalPreview(previewUrl);

    try {
      const signRes = await fetch('/api/admin/upload-sign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          mimeType: file.type,
          size: file.size,
        }),
      });

      const signData = (await signRes.json()) as {
        error?: string;
        mode?: 'cloudinary' | 'local';
        cloudName?: string;
        apiKey?: string;
        timestamp?: number;
        folder?: string;
        signature?: string;
        uploadUrl?: string;
      };

      if (!signRes.ok) {
        throw new Error(signData.error || 'Could not authorize upload.');
      }

      const formData = new FormData();
      let targetUrl = '';
      const headers: Record<string, string> = {};

      if (signData.mode === 'cloudinary' && signData.cloudName) {
        formData.append('file', file);
        formData.append('api_key', signData.apiKey || '');
        formData.append('timestamp', String(signData.timestamp || ''));
        formData.append('signature', signData.signature || '');
        formData.append('folder', signData.folder || 'funny-chobi');
        targetUrl = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
          signData.cloudName
        )}/image/upload`;
      } else {
        formData.append('file', file);
        targetUrl = signData.uploadUrl || '/api/admin/upload-local';
        headers['X-CSRF-Token'] = csrfToken;
      }

      const uploaded = await new Promise<{
        secure_url: string;
        public_id?: string;
        width?: number;
        height?: number;
        format?: string;
      }>((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', targetUrl);
        for (const [k, v] of Object.entries(headers)) {
          xhr.setRequestHeader(k, v);
        }
        xhr.upload.onprogress = (evt) => {
          if (evt.lengthComputable) {
            const pct = Math.min(98, Math.max(10, Math.round((evt.loaded / evt.total) * 100)));
            setUploadProgress(pct);
          }
        };
        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              resolve(JSON.parse(xhr.responseText));
            } catch {
              reject(new Error('Invalid upload response.'));
            }
          } else {
            try {
              const errJson = JSON.parse(xhr.responseText) as { error?: string };
              reject(new Error(errJson.error || 'Image upload failed.'));
            } catch {
              reject(new Error('Image upload failed.'));
            }
          }
        };
        xhr.onerror = () => reject(new Error('Network error during upload.'));
        xhr.send(formData);
      });

      setUploadProgress(100);
      setImageUrl(uploaded.secure_url);
      setPublicId(uploaded.public_id || '');
      setWidth(Number(uploaded.width) || 0);
      setHeight(Number(uploaded.height) || 0);
      setFormat(uploaded.format || 'jpg');
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  async function handleSave(targetStatus: PostStatus) {
    if (!csrfToken) {
      setSaveError('Session expired. Please sign in again.');
      return;
    }
    if (!imageUrl) {
      setSaveError('Please upload an image first.');
      return;
    }
    if (title.trim().length < 2) {
      setSaveError('Please enter a title of at least 2 characters.');
      return;
    }

    setSaving(true);
    setSaveError(null);
    setSaveNotice(null);

    const cleanSlug = (slug.trim() || slugify(title)).replace(/^-+|-+$/g, '');

    try {
      const endpoint = isEdit
        ? `/api/admin/posts/${existingPost!.id}`
        : '/api/admin/posts';
      const method = isEdit ? 'PATCH' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({
          title: title.trim(),
          slug: cleanSlug,
          caption: caption.trim(),
          alt_text: (altText.trim() || title.trim()).slice(0, 300),
          image_url: imageUrl,
          cloudinary_public_id: publicId,
          width,
          height,
          format,
          status: targetStatus,
        }),
      });

      const data = (await res.json()) as { error?: string; post?: Post };
      if (!res.ok || !data.post) {
        setSaveError(data.error || 'Could not save post.');
        return;
      }

      setStatus(data.post.status);
      setSlug(data.post.slug);
      setSavedPost(data.post);
      setSaveNotice(
        data.post.status === 'published'
          ? 'Drawing published! Your shareable URL is ready below.'
          : 'Draft saved safely.'
      );

      if (!isEdit) {
        router.replace(`/admin/posts/${data.post.id}`);
      }
    } catch {
      setSaveError('Network error while saving post.');
    } finally {
      setSaving(false);
    }
  }

  function getFullShareUrl(postSlug: string): string {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/post/${postSlug}`;
    }
    return `/post/${postSlug}`;
  }

  async function handleCopyShareUrl() {
    if (!savedPost) return;
    const url = getFullShareUrl(savedPost.slug);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2400);
    } catch {
      // Ignore clipboard failure
    }
  }

  const previewSrc = imageUrl || localPreview;
  const activePostSlug = savedPost?.slug || slug;

  return (
    <div className="space-y-8">
      {savedPost && savedPost.status === 'published' && (
        <div className="border border-neutral-950 bg-white p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Published Share URL (Ready for Facebook Comments)
              </p>
              <p className="truncate font-mono text-sm font-medium text-neutral-950">
                {getFullShareUrl(savedPost.slug)}
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopyShareUrl}
                className="inline-flex min-h-10 items-center gap-2 border border-neutral-950 bg-neutral-950 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800"
              >
                {copiedUrl ? (
                  <Check className="h-3.5 w-3.5" strokeWidth={2} />
                ) : (
                  <Copy className="h-3.5 w-3.5" strokeWidth={1.75} />
                )}
                <span>{copiedUrl ? 'Copied Link' : 'Copy Link'}</span>
              </button>
              <Link
                href={`/post/${savedPost.slug}`}
                target="_blank"
                className="inline-flex min-h-10 items-center gap-1.5 border border-neutral-300 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-900 hover:border-neutral-950"
              >
                <span>Open Page</span>
                <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Link>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Image Upload Column */}
        <div className="space-y-4 lg:col-span-5">
          <div className="border border-neutral-200 bg-white p-4 sm:p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-950">Drawing Image</h2>
              {width > 0 && height > 0 && (
                <span className="font-mono text-xs tabular-nums text-neutral-500">
                  {width} &times; {height} {format.toUpperCase()}
                </span>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) uploadFileToServerOrCloudinary(file);
              }}
            />

            {previewSrc ? (
              <div className="mt-4 space-y-3">
                <div className="relative flex min-h-56 items-center justify-center overflow-hidden border border-neutral-200 bg-neutral-50 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewSrc}
                    alt={altText || title || 'Preview'}
                    className="max-h-80 w-auto max-w-full object-contain"
                  />
                </div>

                {uploading && (
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-xs text-neutral-600">
                      <span>Uploading drawing...</span>
                      <span className="font-mono tabular-nums">{uploadProgress}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden bg-neutral-200">
                      <div
                        className="h-full bg-neutral-950 transition-all duration-150"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-10 w-full items-center justify-center gap-2 border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:border-neutral-950 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{uploading ? 'Uploading...' : 'Replace Image'}</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 flex min-h-60 w-full flex-col items-center justify-center gap-3 border border-dashed border-neutral-300 bg-neutral-50 p-6 text-center transition-colors hover:border-neutral-950 hover:bg-white"
              >
                <ImagePlus className="h-8 w-8 text-neutral-500" strokeWidth={1.5} />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-neutral-950">
                    Tap to choose an image
                  </p>
                  <p className="text-xs text-neutral-500">
                    JPG, PNG, WebP, or GIF up to 10 MB
                  </p>
                </div>
              </button>
            )}

            {uploadError && (
              <div className="mt-3 space-y-2 border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <p className="font-medium">{uploadError}</p>
                {selectedFile && (
                  <button
                    type="button"
                    onClick={() => uploadFileToServerOrCloudinary(selectedFile)}
                    className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-2"
                  >
                    <RefreshCw className="h-3 w-3" />
                    <span>Retry upload</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Metadata Form Column */}
        <div className="space-y-5 lg:col-span-7">
          <div className="space-y-5 border border-neutral-200 bg-white p-5 sm:p-6">
            <div>
              <label htmlFor="post-title" className="block text-xs font-semibold text-neutral-800">
                Title <span className="text-neutral-400">(English or বাংলা)</span>
              </label>
              <input
                id="post-title"
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. Monday Morning Tea Disaster"
                className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="post-slug" className="block text-xs font-semibold text-neutral-800">
                  URL Slug
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setSlugManuallyEdited(false);
                    setSlug(title.trim() ? slugify(title) : '');
                  }}
                  className="text-[11px] font-medium text-neutral-500 hover:text-neutral-950 hover:underline"
                >
                  Auto-generate from title
                </button>
              </div>
              <div className="mt-1.5 flex items-center border border-neutral-300 bg-neutral-50 focus-within:border-neutral-950">
                <span className="shrink-0 border-r border-neutral-200 px-3 py-2.5 font-mono text-xs text-neutral-500">
                  /post/
                </span>
                <input
                  id="post-slug"
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  placeholder="monday-morning-tea-disaster"
                  className="min-w-0 flex-1 bg-white px-3 py-2.5 font-mono text-xs text-neutral-950 placeholder:text-neutral-400 focus:outline-none"
                />
              </div>
              {activePostSlug && (
                <p className="mt-1 truncate font-mono text-[11px] text-neutral-500">
                  Share URL: /post/{activePostSlug}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="post-caption" className="block text-xs font-semibold text-neutral-800">
                Caption
              </label>
              <textarea
                id="post-caption"
                rows={4}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Write a short funny caption or context for readers..."
                className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="post-alt" className="block text-xs font-semibold text-neutral-800">
                Image Alt Text <span className="text-neutral-400">(SEO &amp; accessibility)</span>
              </label>
              <input
                id="post-alt"
                type="text"
                value={altText}
                onChange={(e) => setAltText(e.target.value)}
                placeholder="Describe what happens in the drawing..."
                className="mt-1.5 w-full border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
              />
            </div>

            {saveError && (
              <p
                role="alert"
                className="border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
              >
                {saveError}
              </p>
            )}

            {saveNotice && (
              <p
                role="status"
                className="border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-xs font-medium text-neutral-900"
              >
                {saveNotice}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 pt-5">
              <div className="text-xs text-neutral-500">
                Current status:{' '}
                <span className="font-semibold text-neutral-950">
                  {status === 'published' ? 'Published' : 'Draft'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={saving || uploading}
                  onClick={() => handleSave('draft')}
                  className="inline-flex min-h-11 items-center justify-center border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-900 transition-colors hover:border-neutral-950 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : status === 'published' ? 'Unpublish to Draft' : 'Save Draft'}
                </button>

                <button
                  type="button"
                  disabled={saving || uploading}
                  onClick={() => handleSave('published')}
                  className="inline-flex min-h-11 items-center justify-center border border-neutral-950 bg-neutral-950 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
                >
                  {saving
                    ? 'Saving...'
                    : status === 'published'
                    ? 'Update Published'
                    : 'Publish Drawing'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
