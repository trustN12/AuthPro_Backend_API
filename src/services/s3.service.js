
import {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";

import { s3 } from "../config/s3.js";
import { env } from "../config/env.js";

const BUCKET = env.AWS_S3_BUCKET;

const allowedImageTypes = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

// 1. Upload profile image
export async function uploadProfileImage({
  userId,
  buffer,
  mimetype,
}) {
  const extension = allowedImageTypes[mimetype];

  if (!extension) {
    throw new Error("Unsupported image type");
  }

  const key = `profiles/${userId}/${randomUUID()}.${extension}`;

  await s3.send(
    new PutObjectCommand({
      Bucket: BUCKET,
      Key: key,
      Body: buffer,
      ContentType: mimetype,
      ServerSideEncryption: "AES256",
    })
  );

  return key;
}

// 2. Generate temporary image URL
export async function getProfileImageUrl(key) {
  if (!key) return null;

  const command = new GetObjectCommand({
    Bucket: BUCKET,
    Key: key,
  });

  return getSignedUrl(s3, command, {
    expiresIn: 300,
  });
}

// 3. Delete profile image
export async function deleteProfileImage(key) {
  if (!key) return;

  await s3.send(
    new DeleteObjectCommand({
      Bucket: BUCKET,
      Key: key,
    })
  );
}
