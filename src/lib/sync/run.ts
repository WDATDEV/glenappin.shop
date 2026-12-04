import { indexCatalog } from "@/lib/search/engine";
import { syncItems } from "@/lib/sync/items";
import { logPhase, syncLog, type PhaseResult } from "@/lib/sync/log";
import { syncPrices } from "@/lib/sync/prices";
import { discontinueMissing, syncProducts } from "@/lib/sync/products";
import { syncSlugs } from "@/lib/sync/slugs";
import { syncStock } from "@/lib/sync/stock";

export async function runCatalogSync(options: {
  full: boolean;
  dryRun: boolean;
}): Promise<PhaseResult[]> {
  const results: PhaseResult[] = [];
  let seen: string[] = [];
  let catalogRead = false;

  results.push(
    await runPhase("products", async () => {
      const result = await syncProducts({ dryRun: options.dryRun });
      seen = result.seen;
      catalogRead = true;
      return {
        phase: result.phase,
        processed: result.processed,
        failed: result.failed,
      };
    }),
  );
  results.push(await runPhase("items", () => syncItems(options)));
  if (options.full && !options.dryRun && catalogRead) {
    results.push(await runPhase("products", () => discontinueMissing(seen)));
  }
  results.push(
    await runPhase("prices", () => syncPrices({ dryRun: options.dryRun })),
  );
  results.push(
    await runPhase("stock", () => syncStock({ dryRun: options.dryRun })),
  );
  results.push(
    await runPhase("slugs", () => syncSlugs({ dryRun: options.dryRun })),
  );
  if (!options.dryRun) {
    results.push(
      await runPhase("search", async () => ({
        phase: "search",
        processed: await indexCatalog(),
        failed: 0,
      })),
    );
  }

  return results;
}

async function runPhase(
  phase: PhaseResult["phase"],
  run: () => Promise<PhaseResult>,
): Promise<PhaseResult> {
  try {
    const result = await run();
    logPhase(result);
    return result;
  } catch (error) {
    const result: PhaseResult = { phase, processed: 0, failed: 1 };
    syncLog.error({
      ...result,
      err: error instanceof Error ? error.message : "failed",
    });
    return result;
  }
}
