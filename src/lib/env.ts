import "server-only";

import { z } from "zod";

const requiredText = z.string().trim().min(1);

const publicSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.url(),
});

const serverSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
  DATABASE_URL: requiredText,
  ERP_BASE_URL: z
    .url()
    .refine((value) => value.endsWith("/public/v1"), "ERP_BASE_URL must end with /public/v1"),
  ERP_CLIENT_ID: requiredText,
  ERP_CLIENT_SECRET: requiredText,
  ERP_WEBHOOK_SECRET: requiredText,
  CRM_BASE_URL: z.url(),
  CRM_SHOP_TOKEN: requiredText,
  UPSTASH_REDIS_REST_URL: z.url(),
  UPSTASH_REDIS_REST_TOKEN: requiredText,
  CRON_SECRET: requiredText,
  SANITY_PROJECT_ID: requiredText,
  SANITY_DATASET: requiredText,
  SANITY_STUDIO_PROJECT_ID: requiredText,
  SANITY_STUDIO_DATASET: requiredText,
  SANITY_READ_TOKEN: requiredText,
  SANITY_WRITE_TOKEN: requiredText,
  MEILISEARCH_HOST: z.url(),
  MEILISEARCH_API_KEY: requiredText,
  SANITY_WEBHOOK_SECRET: requiredText,
});

type Issue = { path: PropertyKey[] };

function issueKey(issue: Issue): string {
  const key = issue.path.map(String).join(".");
  return key || "environment";
}

function invalidEnvironment(issues: Issue[]): never {
  const keys = [...new Set(issues.map(issueKey))];
  const lines = keys.map((key) => `- ${key}`);
  throw new Error(
    `Missing or invalid environment variables:\n${lines.join("\n")}`,
  );
}

function loadEnv() {
  const publicResult = publicSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  });
  const serverResult = serverSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    LOG_LEVEL: process.env.LOG_LEVEL,
    DATABASE_URL: process.env.DATABASE_URL,
    ERP_BASE_URL: process.env.ERP_BASE_URL,
    ERP_CLIENT_ID: process.env.ERP_CLIENT_ID,
    ERP_CLIENT_SECRET: process.env.ERP_CLIENT_SECRET,
    ERP_WEBHOOK_SECRET: process.env.ERP_WEBHOOK_SECRET,
    CRM_BASE_URL: process.env.CRM_BASE_URL,
    CRM_SHOP_TOKEN: process.env.CRM_SHOP_TOKEN,
    UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
    UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
    CRON_SECRET: process.env.CRON_SECRET,
    SANITY_PROJECT_ID: process.env.SANITY_PROJECT_ID,
    SANITY_DATASET: process.env.SANITY_DATASET,
    SANITY_STUDIO_PROJECT_ID: process.env.SANITY_STUDIO_PROJECT_ID,
    SANITY_STUDIO_DATASET: process.env.SANITY_STUDIO_DATASET,
    SANITY_READ_TOKEN: process.env.SANITY_READ_TOKEN,
    SANITY_WRITE_TOKEN: process.env.SANITY_WRITE_TOKEN,
    MEILISEARCH_HOST: process.env.MEILISEARCH_HOST,
    MEILISEARCH_API_KEY: process.env.MEILISEARCH_API_KEY,
    SANITY_WEBHOOK_SECRET: process.env.SANITY_WEBHOOK_SECRET,
  });

  const issues: Issue[] = [];
  if (!publicResult.success) {
    issues.push(...publicResult.error.issues);
  }
  if (!serverResult.success) {
    issues.push(...serverResult.error.issues);
  }
  if (issues.length > 0) {
    invalidEnvironment(issues);
  }
  if (!publicResult.success || !serverResult.success) {
    invalidEnvironment(issues);
  }

  return {
    publicEnv: publicResult.data,
    serverEnv: serverResult.data,
  };
}

const env = loadEnv();

/** Safe to render. This is the only environment value that may reach the browser. */
export const publicEnv = env.publicEnv;

/** Server-only. Never pass this object into a Client Component. */
export const serverEnv = env.serverEnv;
