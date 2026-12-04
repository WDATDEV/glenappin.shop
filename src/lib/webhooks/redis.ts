import "server-only";

import { Redis } from "@upstash/redis";

import { serverEnv } from "@/lib/env";

const DELIVERY_TTL_SECONDS = 172800;

function redis(): Redis {
  return new Redis({
    url: serverEnv.UPSTASH_REDIS_REST_URL,
    token: serverEnv.UPSTASH_REDIS_REST_TOKEN,
  });
}

function deliveryKey(id: string): string {
  return `erp:delivery:${id}`;
}

/** True when this process claimed the delivery. False when it was already seen. */
export async function claimDelivery(id: string): Promise<boolean> {
  const result = await redis().set(deliveryKey(id), "1", { nx: true, ex: DELIVERY_TTL_SECONDS });
  return result === "OK";
}

export async function releaseDelivery(id: string): Promise<void> {
  await redis().del(deliveryKey(id));
}

export async function pingRedis(): Promise<void> {
  const result = await redis().ping();
  if (result !== "PONG") throw new Error("Redis ping failed");
}
