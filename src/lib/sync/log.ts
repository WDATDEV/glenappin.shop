import pino from "pino";

export const syncLog = pino({ level: "info", base: null });

export type SyncPhase =
  | "products"
  | "items"
  | "prices"
  | "stock"
  | "slugs"
  | "search";

export type PhaseResult = {
  phase: SyncPhase;
  processed: number;
  failed: number;
};

export function logPhase(result: PhaseResult): void {
  syncLog.info(result);
}

export function logSkuFailure(phase: SyncPhase, sku: string, error: unknown): void {
  syncLog.error({
    phase,
    sku,
    err: error instanceof Error ? error.message : "failed",
  });
}
