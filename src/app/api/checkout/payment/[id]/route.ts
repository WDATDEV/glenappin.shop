import { NextResponse } from "next/server";

import { CrmError, readPayment } from "@/lib/crm";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params): Promise<NextResponse> {
  const id = (await params).id;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return NextResponse.json({ ok: false, code: "VALIDATION_FAILED", message: "Unknown payment." }, { status: 400 });
  }
  try {
    const payment = await readPayment(id);
    return NextResponse.json({
      ok: true,
      paymentId: payment.paymentId,
      status: payment.status,
      message: payment.message,
      erpOrderNumber: payment.erpOrderNumber,
      erpStatus: payment.erpStatus,
      shippingIncluded: payment.shippingIncluded,
      currency: payment.currency,
      grossTotal: payment.quote?.grossTotal ?? null,
      lines: payment.quote?.lines ?? [],
    });
  } catch (error) {
    if (error instanceof CrmError) {
      return NextResponse.json({ ok: false, code: error.code, message: error.message }, { status: error.status });
    }
    return NextResponse.json({ ok: false, code: "PAYMENT_UNAVAILABLE", message: "The payment could not be read." }, { status: 502 });
  }
}
