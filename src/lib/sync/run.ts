import { logPhase, type PhaseResult } from "@/lib/sync/log";

export async function runCatalogSync(_options: {
  full: boolean;
  dryRun: boolean;
}): Promise<PhaseResult[]> {
  const result: PhaseResult = { phase: "products", processed: 0, failed: 0 };
  logPhase(result);
  return [result];
}
