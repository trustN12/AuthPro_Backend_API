
import {
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

import { randomUUID } from "node:crypto";
import { s3 } from "../config/s3.js";
import { env } from "../config/env.js";

const bucket = env.AWS_S3_BUCKET;
const key = `profiles/test/${randomUUID()}.txt`;
const content = "AuthPro Amazon S3 connection successful!";

let uploaded = false;

async function testS3() {
  try {
    console.log("Starting Amazon S3 test...");

    // 1. Upload test object
    await s3.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        Body: content,
        ContentType: "text/plain",
      })
    );

    uploaded = true;
    console.log("Upload successful");

    // 2. Retrieve test object
    const response = await s3.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );

    const data = await response.Body.transformToString();

    if (data !== content) {
      throw new Error("Retrieved content does not match");
    }

    console.log("Retrieve successful");
    console.log("File content:", data);

  } catch (error) {
    console.error("S3 test failed:", error.name, error.message);
    process.exitCode = 1;
  } finally {
    // 3. Delete test object
    try {
      if (uploaded) {
        await s3.send(
          new DeleteObjectCommand({
            Bucket: bucket,
            Key: key,
          })
        );

        console.log("Delete successful");
      }
    } catch (error) {
      console.error("Cleanup failed:", error.message);
      console.error("Remaining object key:", key);
      process.exitCode = 1;
    } finally {
      s3.destroy();
    }
  }

  if (!process.exitCode) {
    console.log("All Amazon S3 tests passed!");
  }
}

testS3();
