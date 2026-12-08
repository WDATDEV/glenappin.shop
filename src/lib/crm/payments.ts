import "server-only";

import { crmRequest } from "@/lib/crm/client";
import type { CrmPayment } from "@/lib/crm/types";

export type PaymentRequest = {
  reference: string;
  customerEmail: string;
  name: string;
  shippingAddress: {
    addressLine1: string;
    city: string;
    postcode: string;
    country: string;
  };
  lines: { sku: string; qty: string }[];
};

export async function createPayment(input: PaymentRequest): Promise<CrmPayment> {
  return paymentOf(await crmRequest("/api/v1/payments", { method: "POST", body: input }));
}

export async function readPayment(paymentId: string): Promise<CrmPayment> {
  return paymentOf(await crmRequest(`/api/v1/payments/${encodeURIComponent(paymentId)}`));
}

function paymentOf(value: unknown): CrmPayment {
  const row = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const quote = row.quote && typeof row.quote === "object" ? (row.quote as Record<string, unknown>) : null;
  return {
    paymentId: typeof row.paymentId === "string" ? row.paymentId : "",
    status: typeof row.status === "string" ? row.status : "",
    publishableKey: typeof row.publishableKey === "string" ? row.publishableKey : null,
    clientSecret: typeof row.clientSecret === "string" ? row.clientSecret : null,
    currency: typeof row.currency === "string" ? row.currency : null,
    shippingIncluded: row.shippingIncluded === true,
    message: typeof row.message === "string" ? row.message : null,
    erpOrderNumber: typeof row.erpOrderNumber === "string" ? row.erpOrderNumber : null,
    erpStatus: typeof row.erpStatus === "string" ? row.erpStatus : null,
    quote: quote
      ? {
          currency: typeof quote.currency === "string" ? quote.currency : null,
          grossTotal: typeof quote.grossTotal === "string" ? quote.grossTotal : null,
          lines: Array.isArray(quote.lines)
            ? quote.lines.flatMap((line) => {
                if (!line || typeof line !== "object") return [];
                const item = line as Record<string, unknown>;
                if (typeof item.sku !== "string" || typeof item.qty !== "string") return [];
                return [{
                  sku: item.sku,
                  qty: item.qty,
                  backOrderedQty: typeof item.backOrderedQty === "string" ? item.backOrderedQty : null,
                }];
              })
            : [],
        }
      : null,
  };
}
