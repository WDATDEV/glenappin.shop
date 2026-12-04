import "server-only";

import { erp } from "@/lib/erp/api";
import { ErpError } from "@/lib/erp/errors";
import type {
  ErpAvailabilityList,
  ErpChannelConfig,
  ErpPriceList,
  ErpProductPage,
  ErpSyncItem,
} from "@/lib/erp/types";

const PAGE_SIZE = 100;
const BATCH_SIZE = 50;

type SyncItemPage = {
  items: ErpSyncItem[];
  nextCursor: string;
  hasMore: boolean;
};

export async function* allProducts(limit = PAGE_SIZE): AsyncGenerator<ErpProductPage> {
  let cursor: string | undefined;
  do {
    const page = await read(() =>
      erp.GET("/products", { params: { query: { limit, cursor } } }),
    );
    yield page;
    cursor = page.nextCursor ?? undefined;
  } while (cursor);
}

export async function* allSyncItems(since?: string): AsyncGenerator<SyncItemPage> {
  let cursor: string | undefined;
  do {
    const page = await read(() =>
      erp.GET("/sync/items", {
        params: { query: { limit: PAGE_SIZE, ...(cursor ? { cursor } : since ? { since } : {}) } },
      }),
    );
    yield page;
    cursor = page.hasMore && page.nextCursor ? page.nextCursor : undefined;
  } while (cursor);
}

export async function getPrices(skus: string[]): Promise<ErpPriceList> {
  const lists: ErpPriceList[] = [];
  for (const batch of chunk(skus, BATCH_SIZE)) {
    lists.push(
      await read(() => erp.GET("/prices", { params: { query: { skus: batch.join(",") } } })),
    );
  }
  return {
    currency: lists.find((list) => list.currency)?.currency ?? null,
    pricesIncludeTax: lists.find((list) => list.pricesIncludeTax !== null)?.pricesIncludeTax ?? null,
    items: lists.flatMap((list) => list.items),
  };
}

export async function getAvailability(skus: string[]): Promise<ErpAvailabilityList> {
  const lists: ErpAvailabilityList[] = [];
  for (const batch of chunk(skus, BATCH_SIZE)) {
    lists.push(
      await read(() => erp.GET("/availability", { params: { query: { skus: batch.join(",") } } })),
    );
  }
  return { items: lists.flatMap((list) => list.items) };
}

export async function getChannelConfig(): Promise<ErpChannelConfig> {
  return read(() => erp.GET("/channel/config"));
}

export function chunk<T>(items: T[], size: number): T[][] {
  if (items.length === 0) throw new ErpError("EMPTY_BATCH", 400);
  const batches: T[][] = [];
  for (let index = 0; index < items.length; index += size) {
    const batch = items.slice(index, index + size);
    if (batch.length === 0) throw new ErpError("EMPTY_BATCH", 400);
    batches.push(batch);
  }
  return batches;
}

async function read<T>(
  run: () => Promise<{ data?: T; response: Response }>,
): Promise<T> {
  const result = await run();
  if (result.data === undefined) throw new ErpError("INVALID_JSON", result.response.status);
  return result.data;
}
