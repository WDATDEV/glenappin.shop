import "server-only";

import { logger } from "@/lib/log";

type ErrorFields = {
  code?: string;
  message?: string;
  correlationId?: string;
  details?: unknown;
};

export class ErpError extends Error {
  readonly code: string;
  readonly status: number;
  readonly correlationId?: string;
  readonly details?: unknown;

  constructor(code: string, status: number, body?: unknown) {
    const fields = fieldsOf(body);
    super(fields.message ?? code);
    this.name = "ErpError";
    this.code = code;
    this.status = status;
    if (fields.correlationId) this.correlationId = fields.correlationId;
    if (fields.details !== undefined) this.details = fields.details;
  }
}

export async function parseErpError(response: Response): Promise<ErpError> {
  const body = await readBody(response);
  const error = new ErpError(codeOf(body) ?? "ERP_REQUEST_FAILED", response.status, body);
  logger.error(
    { status: response.status, code: error.code, correlationId: error.correlationId },
    "ERP request failed",
  );
  return error;
}

export function logErpError(error: ErpError, message: string): void {
  logger.error(
    { status: error.status, code: error.code, correlationId: error.correlationId },
    message,
  );
}

async function readBody(response: Response): Promise<unknown> {
  const text = await response.clone().text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return text;
  }
}

function codeOf(body: unknown): string | undefined {
  return fieldsOf(body).code;
}

function fieldsOf(body: unknown): ErrorFields {
  if (!body || typeof body !== "object") return {};
  const error = (body as { error?: unknown }).error;
  if (!error || typeof error !== "object") return {};
  const record = error as Record<string, unknown>;
  return {
    code: typeof record.code === "string" ? record.code : undefined,
    message: typeof record.message === "string" ? record.message : undefined,
    correlationId: typeof record.correlationId === "string" ? record.correlationId : undefined,
    details: "details" in record ? record.details : undefined,
  };
}
