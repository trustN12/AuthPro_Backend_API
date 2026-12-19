import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5001),

  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),

  CLIENT_URL: z.string().min(1, "CLIENT_URL is required"),

  API_BASE_URL: z.string().url("API_BASE_URL must be a valid URL"),

  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),

  REDIS_URL: z
    .string()
    .url("REDIS_URL must be a valid URL")
    .default("redis://127.0.0.1:6379"),

  ACCESS_TOKEN_SECRET: z.string().min(32),
  REFRESH_TOKEN_SECRET: z.string().min(32),

  ACCESS_TOKEN_EXPIRES_IN: z.string().default("15m"),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default("7d"),

  PASSWORD_RESET_URL: z.string().url(),

  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().int().positive(),
  SMTP_USER: z.string().min(1),
  SMTP_PASS: z.string().min(1),

  EMAIL_FROM: z.string().min(1),

  // Amazon S3
  AWS_PROFILE: z.string().min(1),
  AWS_REGION: z.string().min(1),
  AWS_S3_BUCKET: z.string().min(1),


  //OLLAMA AI
  OLLAMA_BASE_URL: z.string().url().default("http://127.0.0.1:11434"),

  OLLAMA_MODEL: z.string().min(1).default("qwen2.5:1.5b"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error("Invalid environment configuration:");

  for (const issue of parsedEnv.error.issues) {
    console.error(`- ${issue.path.join(".")}: ${issue.message}`);
  }

  process.exit(1);
}

if (
  parsedEnv.data.ACCESS_TOKEN_SECRET === parsedEnv.data.REFRESH_TOKEN_SECRET
) {
  console.error(
    "ACCESS_TOKEN_SECRET and REFRESH_TOKEN_SECRET must be different.",
  );

  process.exit(1);
}

export const env = Object.freeze(parsedEnv.data);
