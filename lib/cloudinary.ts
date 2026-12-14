import { sha1Hex } from './security';

export interface CloudinaryEnvConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

export function getCloudinaryConfig(env?: {
  CLOUDINARY_CLOUD_NAME?: string;
  CLOUDINARY_API_KEY?: string;
  CLOUDINARY_API_SECRET?: string;
}): CloudinaryEnvConfig | null {
  const cloudName = (env?.CLOUDINARY_CLOUD_NAME ?? process.env.CLOUDINARY_CLOUD_NAME ?? '').trim();
  const apiKey = (env?.CLOUDINARY_API_KEY ?? process.env.CLOUDINARY_API_KEY ?? '').trim();
  const apiSecret = (env?.CLOUDINARY_API_SECRET ?? process.env.CLOUDINARY_API_SECRET ?? '').trim();

  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  return { cloudName, apiKey, apiSecret };
}

export async function signCloudinaryUpload(
  config: CloudinaryEnvConfig,
  folder = 'funny-chobi'
): Promise<{
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  signature: string;
}> {
  const timestamp = Math.floor(Date.now() / 1000);
  // Cloudinary signature string: alphabetically sorted parameters + api_secret
  const paramsToSign = `folder=${folder}&timestamp=${timestamp}${config.apiSecret}`;
  const signature = await sha1Hex(paramsToSign);

  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    timestamp,
    folder,
    signature,
  };
}

export async function destroyCloudinaryAsset(
  config: CloudinaryEnvConfig,
  publicId: string
): Promise<boolean> {
  if (!publicId) return false;
  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = `public_id=${publicId}&timestamp=${timestamp}${config.apiSecret}`;
  const signature = await sha1Hex(paramsToSign);

  const formData = new URLSearchParams();
  formData.set('public_id', publicId);
  formData.set('api_key', config.apiKey);
  formData.set('timestamp', String(timestamp));
  formData.set('signature', signature);

  try {
    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloudName)}/image/destroy`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString(),
      }
    );
    return res.ok;
  } catch {
    return false;
  }
}
