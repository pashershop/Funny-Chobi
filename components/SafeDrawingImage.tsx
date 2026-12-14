'use client';

import Image from 'next/image';
import { ImageOff } from 'lucide-react';
import { useState } from 'react';

interface SafeDrawingImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  fill?: boolean;
  sizes?: string;
  priority?: boolean;
  className?: string;
}

export default function SafeDrawingImage({
  src,
  alt,
  width = 1200,
  height = 900,
  fill = false,
  sizes = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw',
  priority = false,
  className = '',
}: SafeDrawingImageProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={`flex flex-col items-center justify-center gap-2 bg-neutral-100 p-4 text-center text-neutral-500 ${
          fill ? 'absolute inset-0' : 'min-h-48 w-full'
        }`}
      >
        <ImageOff className="h-6 w-6 text-neutral-400" strokeWidth={1.5} />
        <span className="line-clamp-2 text-xs font-medium text-neutral-600">{alt}</span>
      </div>
    );
  }

  const isSupportedOptimizedHost =
    src.startsWith('/') || src.includes('res.cloudinary.com');

  if (!isSupportedOptimizedHost) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt}
        width={fill ? undefined : width}
        height={fill ? undefined : height}
        loading={priority ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        loading={priority ? 'eager' : 'lazy'}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      width={width > 0 ? width : 1200}
      height={height > 0 ? height : 900}
      sizes={sizes}
      priority={priority}
      loading={priority ? 'eager' : 'lazy'}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
