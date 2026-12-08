"use client";

import { useEffect, useState } from "react";

import { Link } from "@/components/ui/Link";

type PaymentView = {
  ok: true;
  status: string;
  message: string | null;
  erpOrderNumber: string | null;
  erpStatus: string | null;
  shippingIncluded: boolean;
  grossTotal: string | null;
  currency: string | null;
  lines: { sku: string; qty: string; backOrderedQty: string | null }[];
};

const pending = new Set(["REQUIRES_PAYMENT", "PROCESSING", "SUCCEEDED", "SUCCEEDED_PENDING_ERP"]);

export function PaymentStatus({ paymentId }: { paymentId: string }) {
  const [payment, setPayment] = useState<PaymentView | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!paymentId) {
      setError("This page needs a payment from checkout.");
      return;
    }
    let stopped = false;
    async function poll() {
      const response = await fetch(`/api/checkout/payment/${encodeURIComponent(paymentId)}`, { cache: "no-store" });
      const body = (await response.json()) as PaymentView | { ok: false; message?: string };
      if (stopped) return;
      if (!response.ok || !body.ok) {
        setError("message" in body && body.message ? body.message : "The payment could not be read.");
        return;
      }
      setPayment(body);
      if (pending.has(body.status)) window.setTimeout(() => void poll(), 2000);
    }
    void poll();
    return () => {
      stopped = true;
    };
  }, [paymentId]);

  if (error) return <p className="mt-6" role="alert">{error}</p>;
  if (!payment) return <p className="mt-6">Checking the payment with the CRM.</p>;

  return (
    <div className="mt-6 max-w-xl">
      <p>{payment.message ?? payment.status}</p>
      {payment.erpOrderNumber ? <p className="mt-3">Order {payment.erpOrderNumber} ({payment.erpStatus})</p> : null}
      {payment.grossTotal ? (
        <p className="mt-3">
          Product total {payment.grossTotal} {payment.currency}. Shipping is not included.
        </p>
      ) : null}
      <ul className="mt-4 flex flex-col gap-2">
        {payment.lines.map((line) => (
          <li key={line.sku}>
            {line.sku} × {line.qty}
            {line.backOrderedQty && line.backOrderedQty !== "0" ? ` (${line.backOrderedQty} on back order)` : ""}
          </li>
        ))}
      </ul>
      <Link href="/shop" className="mt-8 inline-flex min-h-11 items-center">
        Back to the shop
      </Link>
    </div>
  );
}
