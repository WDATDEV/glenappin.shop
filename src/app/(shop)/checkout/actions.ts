"use server";

import { randomBytes } from "node:crypto";

import { z } from "zod";

import { parseQty } from "@/lib/cart/qty";
import { CrmError, createPayment } from "@/lib/crm";

const paymentSchema = z.object({
  customerEmail: z.email(),
  name: z.string().trim().min(1).max(80),
  addressLine1: z.string().trim().min(1).max(120),
  city: z.string().trim().min(1).max(80),
  postcode: z.string().trim().min(1).max(16),
  country: z.string().trim().length(2),
  lines: z.array(z.object({
    sku: z.string().trim().min(1).max(80),
    qty: z.string().trim().min(1).max(20),
  })).min(1).max(50),
});

export type PaymentStart =
  | { ok: true; paymentId: string; publishableKey: string; clientSecret: string; message: string }
  | { ok: false; code: string; message: string };

export async function startPayment(input: unknown): Promise<PaymentStart> {
  const parsed = paymentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, code: "VALIDATION_FAILED", message: "Check the delivery details and try again." };
  }
  if (parsed.data.lines.some((line) => !parseQty(line.qty))) {
    return { ok: false, code: "VALIDATION_FAILED", message: "Check the quantities and try again." };
  }

  try {
    const payment = await createPayment({
      reference: `GA-${randomBytes(8).toString("hex")}`,
      customerEmail: parsed.data.customerEmail,
      name: parsed.data.name,
      shippingAddress: {
        addressLine1: parsed.data.addressLine1,
        city: parsed.data.city,
        postcode: parsed.data.postcode,
        country: parsed.data.country.toUpperCase(),
      },
      lines: parsed.data.lines,
    });
    if (!payment.paymentId || !payment.publishableKey || !payment.clientSecret) {
      return {
        ok: false,
        code: "PAYMENT_UNAVAILABLE",
        message: payment.message ?? "Payment could not be started.",
      };
    }
    return {
      ok: true,
      paymentId: payment.paymentId,
      publishableKey: payment.publishableKey,
      clientSecret: payment.clientSecret,
      message: payment.message ?? "Shipping is not included in this total.",
    };
  } catch (error) {
    if (error instanceof CrmError) return { ok: false, code: error.code, message: error.message };
    return { ok: false, code: "PAYMENT_UNAVAILABLE", message: "Payment could not be started." };
  }
}
