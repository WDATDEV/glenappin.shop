import "server-only";

import { Redis } from "@upstash/redis";

import { ErpError, logErpError } from "@/lib/erp/errors";
import { serverEnv } from "@/lib/env";

const TOKEN_KEY = "erp:token";
const LOCK_KEY = "erp:token:lock";
const LOCK_TTL_MS = 5000;
const POLL_MS = 200;

export async function getErpToken(): Promise<string> {
  const cached = asToken(await redis().get(TOKEN_KEY));
  if (cached) return cached;

  const locked = await redis().set(LOCK_KEY, "1", { nx: true, px: LOCK_TTL_MS });
  if (locked !== "OK") return waitForToken();

  try {
    const ready = asToken(await redis().get(TOKEN_KEY));
    if (ready) return ready;
    const token = await requestToken();
    const ttl = Math.max(1, Math.floor(token.expires_in * 0.8));
    await redis().set(TOKEN_KEY, token.access_token, { ex: ttl });
    return token.access_token;
  } finally {
    await redis().del(LOCK_KEY);
  }
}

export async function resetErpToken(): Promise<void> {
  await redis().del(TOKEN_KEY);
}

async function waitForToken(): Promise<string> {
  const deadline = Date.now() + LOCK_TTL_MS;
  while (Date.now() < deadline) {
    await sleep(POLL_MS);
    const token = asToken(await redis().get(TOKEN_KEY));
    if (token) return token;
  }
  const error = new ErpError("TOKEN_FAILED", 503);
  logErpError(error, "ERP token lock timed out");
  throw error;
}

async function requestToken(): Promise<{ access_token: string; expires_in: number }> {
  const response = await fetch(`${serverEnv.ERP_BASE_URL}/oauth/token`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      grant_type: "client_credentials",
      client_id: serverEnv.ERP_CLIENT_ID,
      client_secret: serverEnv.ERP_CLIENT_SECRET,
    }),
    cache: "no-store",
  });
  const body = await readBody(response);
  if (!response.ok) {
    const error = new ErpError("TOKEN_FAILED", response.status, body);
    logErpError(error, "ERP token request failed");
    throw error;
  }
  return readToken(body, response.status);
}

function readToken(body: unknown, status: number): { access_token: string; expires_in: number } {
  if (!body || typeof body !== "object") throw tokenFailed(status, body);
  const record = body as Record<string, unknown>;
  if (typeof record.access_token !== "string" || record.access_token.length === 0) {
    throw tokenFailed(status, body);
  }
  if (typeof record.expires_in !== "number" || !Number.isFinite(record.expires_in) || record.expires_in <= 0) {
    throw tokenFailed(status, body);
  }
  return { access_token: record.access_token, expires_in: record.expires_in };
}

function tokenFailed(status: number, body: unknown): ErpError {
  const error = new ErpError("TOKEN_FAILED", status, body);
  logErpError(error, "ERP token response was not valid");
  return error;
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function asToken(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function redis(): Redis {
  return new Redis({
    url: serverEnv.UPSTASH_REDIS_REST_URL,
    token: serverEnv.UPSTASH_REDIS_REST_TOKEN,
  });
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
