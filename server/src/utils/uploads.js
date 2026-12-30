import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_ROOT = path.resolve(currentDir, '../../uploads');
export const HOTEL_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'hotels');

const MIME_EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

const hasValidSignature = (buffer, mime) => {
  if (buffer.length < 12) return false;
  if (mime === 'image/jpeg' || mime === 'image/jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mime === 'image/png') {
    return buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mime === 'image/webp') {
    return buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP';
  }
  return false;
};

const safePrefix = (prefix = 'hotel') =>
  String(prefix)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'hotel';

export const ensureUploadDirectories = async () => {
  await fs.mkdir(HOTEL_UPLOADS_DIR, { recursive: true });
};

export const saveImageBuffer = async (buffer, mimeType, prefix = 'hotel') => {
  const mime = String(mimeType || '').toLowerCase();
  const extension = MIME_EXTENSIONS[mime];
  if (!extension) {
    throw ApiError.badRequest('Only JPEG, PNG and WebP images are accepted', undefined, 'INVALID_IMAGE_TYPE');
  }
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw ApiError.badRequest('The uploaded image is empty', undefined, 'EMPTY_IMAGE');
  }
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw ApiError.badRequest('The image exceeds the 5 MB limit', undefined, 'IMAGE_TOO_LARGE');
  }
  if (!hasValidSignature(buffer, mime)) {
    throw ApiError.badRequest('The uploaded file is not a valid image', undefined, 'INVALID_IMAGE_FILE');
  }

  await ensureUploadDirectories();
  const filename = `${safePrefix(prefix)}-${Date.now().toString(36)}-${crypto
    .randomBytes(5)
    .toString('hex')}${extension}`;
  await fs.writeFile(path.join(HOTEL_UPLOADS_DIR, filename), buffer);
  return `/uploads/hotels/${filename}`;
};

export const decodeImageDataUrl = (dataUrl) => {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([a-zA-Z0-9+/=\s]+)$/.exec(
    String(dataUrl || '')
  );
  if (!match) {
    throw ApiError.badRequest('Invalid image data URL', undefined, 'INVALID_IMAGE_DATA');
  }
  const buffer = Buffer.from(match[2].replace(/\s/g, ''), 'base64');
  if (buffer.length > MAX_IMAGE_BYTES) {
    throw ApiError.badRequest('The image exceeds the 5 MB limit', undefined, 'IMAGE_TOO_LARGE');
  }
  return { buffer, mimeType: match[1] };
};

export const downloadImageToUploads = async (imageUrl, prefix = 'provider') => {
  let parsed;
  try {
    parsed = new URL(imageUrl);
  } catch {
    throw ApiError.badRequest('Invalid remote image URL', undefined, 'INVALID_IMAGE_URL');
  }
  if (!['https:', 'http:'].includes(parsed.protocol)) {
    throw ApiError.badRequest('Remote image URL must use http or https', undefined, 'INVALID_IMAGE_URL');
  }

  const response = await fetch(parsed, {
    redirect: 'follow',
    signal: AbortSignal.timeout(env.IMAGE_SEARCH_TIMEOUT_MS),
    headers: { 'User-Agent': 'YES-INTERNET-Travel/1.0 (hotel photo importer)' },
  });
  if (!response.ok) {
    throw new Error(`Remote image returned HTTP ${response.status}`);
  }
  const contentLength = Number(response.headers.get('content-length') || 0);
  if (contentLength > MAX_IMAGE_BYTES) {
    throw new Error('Remote image exceeds the 5 MB limit');
  }
  const contentType = String(response.headers.get('content-type') || '')
    .split(';')[0]
    .trim()
    .toLowerCase();
  const buffer = Buffer.from(await response.arrayBuffer());
  const localUrl = await saveImageBuffer(buffer, contentType, prefix);
  return { localUrl, width: 0, height: 0, contentType };
};
