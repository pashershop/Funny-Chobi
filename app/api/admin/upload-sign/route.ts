import { NextResponse } from 'next/server';
import { requireAdminWithCsrf } from '@/lib/auth';
import { getCloudinaryConfig, signCloudinaryUpload } from '@/lib/cloudinary';
import { ALLOWED_IMAGE_MIME_TYPES, MAX_IMAGE_SIZE_BYTES } from '@/lib/validation';

export async function POST(request: Request) {
  const auth = await requireAdminWithCsrf(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: 'Invalid upload request.' }, { status: 400 });
  }

  const mimeType = typeof body.mimeType === 'string' ? body.mimeType : '';
  const size = Number(body.size) || 0;

  if (!ALLOWED_IMAGE_MIME_TYPES.includes(mimeType as (typeof ALLOWED_IMAGE_MIME_TYPES)[number])) {
    return NextResponse.json(
      { error: 'Unsupported image format. Please upload JPG, PNG, WebP, or GIF.' },
      { status: 400 }
    );
  }

  if (size <= 0 || size > MAX_IMAGE_SIZE_BYTES) {
    return NextResponse.json(
      { error: 'Image must be larger than 0 bytes and at most 10 MB.' },
      { status: 400 }
    );
  }

  const cloudinary = getCloudinaryConfig();
  if (cloudinary) {
    const signed = await signCloudinaryUpload(cloudinary, 'funny-chobi');
    return NextResponse.json({
      mode: 'cloudinary',
      ...signed,
    });
  }

  return NextResponse.json({
    mode: 'local',
    uploadUrl: '/api/admin/upload-local',
  });
}
