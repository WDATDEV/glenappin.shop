import "server-only";

import createClient from "openapi-fetch";

import { ErpError, logErpError, parseErpError } from "@/lib/erp/errors";
import { getErpToken, resetErpToken } from "@/lib/erp/token";
import type { paths } from "@/lib/erp/schema";
import { serverEnv } from "@/lib/env";
import { logger } from "@/lib/log";

const RATE_LIMIT = 300;
const RATE_WINDOW_MS = 60_000;
const RATE_WARN_AT = Math.floor(RATE_LIMIT * 0.8);
const MAX_RETRIES = 3;

if (!serverEnv.ERP_BASE_URL.endsWith("/public/v1")) {
  throw new Error("ERP_BASE_URL must end with /public/v1");
}

const hits: number[] = [];
let rateAnnounced = false;

export const erp = createClient<paths>({
  baseUrl: serverEnv.ERP_BASE_URL,
  fetch: (input: Request) => globalThis.fetch(input),
});

erp.use({
  async onRequest({ request }) {
    request.headers.set("Authorization", `Bearer ${await getErpToken()}`);
    return request;
  },
  async onResponse({ request, response }) {
    noteRate();
    let current = response;
    let authRetries = 0;
    let rateRetries = 0;

    while (true) {
      if (current.status === 401 && authRetries < 1) {
        authRetries += 1;
        await resetErpToken();
        const retry = request.clone();
        retry.headers.set("Authorization", `Bearer ${await getErpToken()}`);
        noteRate();
        current = await globalThis.fetch(retry);
        continue;
      }
      if ((current.status === 429 || current.status === 503) && rateRetries < MAX_RETRIES) {
        rateRetries += 1;
        await sleep(retryDelay(current));
        noteRate();
        current = await globalThis.fetch(request.clone());
        continue;
      }
      break;
    }

    if (!current.ok) throw await parseErpError(current);
    await assertJson(current);
    return current;
  },
});

function noteRate(now = Date.now()): void {
  const cutoff = now - RATE_WINDOW_MS;
  while (hits.length > 0 && hits[0]! <= cutoff) hits.shift();
  hits.push(now);
  if (hits.length >= RATE_WARN_AT) {
    if (!rateAnnounced) {
      rateAnnounced = true;
      logger.warn({ count: hits.length, limit: RATE_LIMIT }, "ERP call rate reached 80% of the per-minute limit");
    }
    return;
  }
  rateAnnounced = false;
}

function retryDelay(response: Response): number {
  const header = response.headers.get("retry-after");
  if (header && /^\d+$/.test(header)) return Number(header) * 1000;
  return 2000;
}

async function assertJson(response: Response): Promise<void> {
  if (response.status === 204) return;
  const text = await response.clone().text();
  try {
    if (!text) throw new Error("empty");
    JSON.parse(text);
  } catch {
    const error = new ErpError("INVALID_JSON", response.status);
    logErpError(error, "ERP success body was not JSON");
    throw error;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
