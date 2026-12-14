export interface ImageTransformOptions {
  width?: number;
  quality?: 'auto' | number;
  format?: 'auto' | 'webp' | 'avif' | 'jpg';
}

export function getOptimizedImageUrl(
  imageUrl: string,
  options: ImageTransformOptions = {}
): string {
  if (!imageUrl) return '';
  if (!imageUrl.includes('res.cloudinary.com') || !imageUrl.includes('/upload/')) {
    return imageUrl;
  }

  const transforms: string[] = [];
  transforms.push(`f_${options.format ?? 'auto'}`);
  transforms.push(`q_${options.quality ?? 'auto'}`);
  if (options.width && options.width > 0) {
    transforms.push(`w_${Math.round(options.width)}`);
    transforms.push('c_limit');
  }

  const transformString = transforms.join(',');
  return imageUrl.replace('/upload/', `/upload/${transformString}/`);
}
