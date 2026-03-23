import {
  DeleteObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { createId } from "@paralleldrive/cuid2";

const endpoint = process.env.MINIO_ENDPOINT;
const accessKey = process.env.MINIO_ACCESS_KEY;
const secretKey = process.env.MINIO_SECRET_KEY;

const s3 =
  endpoint && accessKey && secretKey
    ? new S3Client({
        endpoint,
        region: "us-east-1",
        credentials: {
          accessKeyId: accessKey,
          secretAccessKey: secretKey,
        },
        forcePathStyle: true,
      })
    : null;

const BUCKET = process.env.MINIO_BUCKET ?? "";
const CDN_URL = process.env.CDN_URL ?? "";

const ALLOWED_TYPES: Record<string, string> = {
  "image/jpeg": "image",
  "image/png": "image",
  "image/webp": "image",
  "video/mp4": "video",
  "video/webm": "video",
  "audio/mpeg": "audio",
  "audio/mp4": "audio",
  "audio/wav": "audio",
};

export function getMediaType(mimeType: string): "image" | "video" | "audio" | null {
  return (ALLOWED_TYPES[mimeType] as "image" | "video" | "audio") ?? null;
}

export async function createUploadUrl({
  userId,
  filename,
  mimeType,
  sizeBytes,
}: {
  userId: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}) {
  if (!s3 || !BUCKET) {
    throw new Error("Object storage is not configured (set MINIO_* env vars)");
  }
  if (!ALLOWED_TYPES[mimeType]) throw new Error("File type not allowed");
  if (sizeBytes > 100 * 1024 * 1024) throw new Error("File too large — 100MB max");

  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 200);
  const objectKey = `uploads/${userId}/${createId()}/${safeName}`;

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: objectKey,
    ContentType: mimeType,
    ContentLength: sizeBytes,
  });

  const uploadUrl = await getSignedUrl(s3, command, { expiresIn: 300 });

  return { uploadUrl, objectKey };
}

export function resolveUrl(objectKey: string): string {
  return `${CDN_URL}/${objectKey}`;
}

export async function deleteObject(objectKey: string) {
  if (!s3 || !BUCKET) return;
  await s3.send(new DeleteObjectCommand({ Bucket: BUCKET, Key: objectKey }));
}
