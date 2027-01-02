import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { tmpdir } from 'node:os';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import sharp from 'sharp';
import { unlink } from 'fs/promises';
import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import env from '../config/env';
import { ApiError } from '../utils/errors';

const uploadRoot = path.resolve(process.cwd(), 'uploads');
let s3: S3Client | null = null;

function getS3(): S3Client | null {
  if (!env.s3.bucket) return null;
  if (!s3) {
    s3 = new S3Client({
      region: env.s3.region,
      endpoint: env.s3.endpoint || undefined,
      forcePathStyle: Boolean(env.s3.endpoint),
      credentials: env.s3.accessKeyId && env.s3.secretAccessKey
        ? { accessKeyId: env.s3.accessKeyId, secretAccessKey: env.s3.secretAccessKey }
        : undefined,
    });
  }
  return s3;
}

export function assertImageFile(file: Express.Multer.File | undefined): Express.Multer.File {
  if (!file) throw new ApiError(400, 'IMAGE_REQUIRED', 'Image is required');
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.mimetype)) throw new ApiError(400, 'INVALID_IMAGE_TYPE', 'Only JPG, PNG and WEBP images are allowed');
  if (file.size > 5 * 1024 * 1024) throw new ApiError(400, 'IMAGE_TOO_LARGE', 'Image must be smaller than 5MB');
  return file;
}

async function processImage(buffer: Buffer, kind: 'avatar' | 'greeting' | 'thumb' | 'campaign'): Promise<Buffer> {
  if (kind === 'campaign') {
    try {
      // Android's FCM image downloader rejects files above 1 MiB.
      const image = await sharp(buffer, { limitInputPixels: 40000000 }).rotate()
        .resize(1024, 768, { fit: 'inside', withoutEnlargement: true })
        .jpeg({ quality: 80 }).toBuffer();
      if (image.length > 1024 * 1024) throw new Error();
      return image;
    } catch {
      throw new ApiError(400, 'INVALID_IMAGE', 'Choose a smaller valid JPG, PNG or WebP image');
    }
  }
  let pipeline = sharp(buffer).rotate();
  if (kind === 'avatar') pipeline = pipeline.resize(512, 512, { fit: 'cover' });
  if (kind === 'greeting') pipeline = pipeline.resize(1080, null, { withoutEnlargement: true });
  if (kind === 'thumb') pipeline = pipeline.resize(480, null, { withoutEnlargement: true });
  return pipeline.jpeg({ quality: kind === 'thumb' ? 75 : 85 }).toBuffer();
}

export async function saveImage(file: Express.Multer.File | undefined, kind: 'avatar' | 'greeting' | 'thumb' | 'campaign'): Promise<string> {
  const valid = assertImageFile(file);
  const processed = await processImage(valid.buffer, kind);
  const key = `${kind}/${Date.now()}-${Math.random().toString(36).slice(2, 10)}.jpg`;
  return storeMedia(key, processed, 'image/jpeg');
}

export async function saveGreeting(file: Express.Multer.File) {
  if (file.mimetype !== 'video/mp4') {
    const imageUrl = await saveImage(file, 'greeting');
    return { mediaType: 'image', imageUrl, thumbUrl: imageUrl, videoUrl: null };
  }
  const id = randomUUID();
  const temp = path.join(tmpdir(), id + '.mp4');
  await writeFile(temp, file.buffer, { flag: 'wx', mode: 0o600 });
  try {
    const { stdout } = await promisify(execFile)(require('@ffprobe-installer/ffprobe').path as string,
      ['-v','error','-protocol_whitelist','file','-f','mov','-show_entries','format=duration:stream=codec_type,duration,codec_name','-of','json',temp],
      { timeout: 15000 });
    const { streams, format } = JSON.parse(stdout);
    const video = streams.find((s: any) => s.codec_type === 'video');
    if (!video || video.codec_name !== 'h264' || !(Number(format.duration) > 0)) throw new Error();
    if (Number(format.duration) > 30 || streams.some((s: any) => Number(s.duration) > 30)) {
      throw new ApiError(400, 'VIDEO_TOO_LONG', 'Video must be 30 seconds or shorter.');
    }
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, 'INVALID_VIDEO', 'Choose a valid H.264 MP4 video.');
  } finally {
    await unlink(temp);
  }
  const videoUrl = await storeMedia('greeting/' + id + '.mp4', file.buffer, 'video/mp4');
  return { mediaType: 'video', videoUrl, imageUrl: null, thumbUrl: null };
}

async function storeMedia(key: string, processed: Buffer, contentType: string) {
  const client = getS3();
  if (client && env.s3.bucket) {
    await client.send(new PutObjectCommand({ Bucket: env.s3.bucket, Key: key, Body: processed, ContentType: contentType }));
    if (env.s3.publicBaseUrl) return `${env.s3.publicBaseUrl.replace(/\/$/, '')}/${key}`;
    if (env.s3.endpoint) return `${env.s3.endpoint.replace(/\/$/, '')}/${env.s3.bucket}/${key}`;
    return `https://${env.s3.bucket}.s3.${env.s3.region}.amazonaws.com/${key}`;
  }
  const absoluteDir = path.join(uploadRoot, path.dirname(key));
  await mkdir(absoluteDir, { recursive: true });
  await writeFile(path.join(absoluteDir, path.basename(key)), processed);
  return `/uploads/${key}`;
}

export async function deleteStoredImage(url?: string | null): Promise<void> {
  if (!url) return;
  try {
    if (url.startsWith('/uploads/')) {
      const key = url.replace(/^\/uploads\//, '');
      await unlink(path.join(uploadRoot, key));
      return;
    }
    const client = getS3();
    if (client && env.s3.bucket) {
      let key = url;
      if (env.s3.publicBaseUrl && url.startsWith(env.s3.publicBaseUrl)) key = url.slice(env.s3.publicBaseUrl.replace(/\/$/, '').length + 1);
      else if (env.s3.endpoint && url.includes(`/${env.s3.bucket}/`)) key = url.split(`/${env.s3.bucket}/`)[1];
      await client.send(new DeleteObjectCommand({ Bucket: env.s3.bucket, Key: key }));
    }
  } catch {
    // Ignore missing objects; account deletion should not fail because an old image is gone.
  }
}
