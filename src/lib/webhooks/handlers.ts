import { prisma } from "@/lib/db";
import { clearCatalogueCache } from "@/lib/crm";
import { stockSkus } from "@/lib/webhooks/payload";
import { releaseDelivery } from "@/lib/webhooks/redis";

export type ErpWebhookJob = {
  id: string;
  type: string;
  payload: unknown;
};

export async function processErpDelivery(job: ErpWebhookJob): Promise<void> {
  try {
    switch (job.type) {
      case "stock.changed":
        await applyStockChanged(job.payload);
        break;
      case "order.updated":
      case "order.shipped":
      case "order.cancelled":
        // TODO: order.updated / order.shipped / order.cancelled once checkout exists.
        console.info(`ERP webhook ${job.type} ignored until checkout exists`);
        break;
      default:
        console.info(`ERP webhook ${job.type} ignored`);
    }
    await prisma.webhookDelivery.update({
      where: { id: job.id },
      data: { processedAt: new Date() },
    });
  } catch (error) {
    console.info(
      "ERP webhook processing failed",
      error instanceof Error ? error.message : "failed",
    );
    try {
      await releaseDelivery(job.id);
    } catch (releaseError) {
      console.info(
        "ERP webhook lock release failed",
        releaseError instanceof Error ? releaseError.message : "failed",
      );
    }
  }
}

async function applyStockChanged(payload: unknown): Promise<void> {
  const skus = stockSkus(payload);
  clearCatalogueCache();
  if (skus.length === 0) {
    console.info("stock.changed had no SKUs");
    return;
  }
  console.info("stock.changed cleared the CRM catalogue cache", skus.join(","));
}
