import { after } from "next/server";

import { processErpDelivery, type ErpWebhookJob } from "@/lib/webhooks/handlers";

export type { ErpWebhookJob };

/**
 * Runs the delivery after the response is sent.
 * BullMQ needs a Redis protocol URL, and this app only has the Upstash REST API.
 * Vercel Queue is not configured. The job stays in this Node process.
 */
export function enqueueErpWebhook(job: ErpWebhookJob): void {
  after(() => processErpDelivery(job));
}
