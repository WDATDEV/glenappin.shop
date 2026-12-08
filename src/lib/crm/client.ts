import "server-only";

import { serverEnv } from "@/lib/env";

export class CrmError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, status: number, message: string) {
    super(message);
    this.name = "CrmError";
    this.code = code;
    this.status = status;
  }
}

export async function crmRequest(path: string, init?: { method?: string; body?: unknown }): Promise<unknown> {
  const base = serverEnv.CRM_BASE_URL.replace(/\/$/, "");
  const response = await fetch(`${base}${path}`, {
    method: init?.method ?? "GET",
    headers: {
      accept: "application/json",
      authorization: `Bearer ${serverEnv.CRM_SHOP_TOKEN}`,
      ...(init?.body === undefined ? {} : { "content-type": "application/json" }),
    },
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const text = await response.text();
  const payload = text ? parseJson(text) : null;
  if (!response.ok) {
    const error = errorOf(payload);
    throw new CrmError(error.code, response.status, error.message);
  }
  return payload;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new CrmError("INVALID_JSON", 502, "The CRM returned a response that was not JSON.");
  }
}

function errorOf(payload: unknown): { code: string; message: string } {
  if (payload && typeof payload === "object" && "error" in payload) {
    const error = (payload as { error?: unknown }).error;
    if (error && typeof error === "object") {
      const row = error as { code?: unknown; message?: unknown };
      return {
        code: typeof row.code === "string" ? row.code : "CRM_ERROR",
        message: typeof row.message === "string" ? row.message : "The CRM request failed.",
      };
    }
  }
  return { code: "CRM_ERROR", message: "The CRM request failed." };
}
