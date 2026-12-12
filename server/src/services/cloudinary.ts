// cloudinary signing helpers
import crypto from 'node:crypto';
import { config } from '../config';

// signs upload or delivery params
export function signParams(params: Record<string, string | number>): string {
  const sorted = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');
  return crypto.createHash('sha1').update(sorted + config.cloudinaryApiSecret).digest('hex');
}

// signed url for an authenticated asset
export function signedDownloadUrl(publicId: string, format: string): string {
  const params: Record<string, string | number> = {
    format,
    public_id: publicId,
    timestamp: Math.round(Date.now() / 1000),
    type: 'authenticated',
  };
  const signature = signParams(params);
  const search = new URLSearchParams({
    ...Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value)])),
    signature,
    api_key: config.cloudinaryApiKey,
  });
  return `https://api.cloudinary.com/v1_1/${config.cloudinaryCloudName}/image/download?${search.toString()}`;
}

// deletes an authenticated asset from cloudinary
export async function destroyAsset(publicId: string): Promise<void> {
  if (!config.cloudinaryCloudName || !config.cloudinaryApiKey || !config.cloudinaryApiSecret) {
    return;
  }

  const params: Record<string, string | number> = {
    public_id: publicId,
    timestamp: Math.round(Date.now() / 1000),
    type: 'authenticated',
  };
  const form = new FormData();
  for (const [key, value] of Object.entries(params)) {
    form.append(key, String(value));
  }
  form.append('signature', signParams(params));
  form.append('api_key', config.cloudinaryApiKey);

  await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloudinaryCloudName}/image/destroy`,
    { method: 'POST', body: form }
  );
}
