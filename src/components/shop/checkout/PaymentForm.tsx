"use client";

import { CardElement, Elements, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe, type Stripe } from "@stripe/stripe-js";
import { useMemo, useState } from "react";

import { startPayment, type PaymentStart } from "@/app/(shop)/checkout/actions";
import { Button } from "@/components/ui/Button";
import { useCart } from "@/lib/cart/store";

const fieldClass = "min-h-11 w-full rounded-sm border border-neutral-200 bg-neutral-0 px-3 text-neutral-950";

export function PaymentForm() {
  const lines = useCart((state) => state.lines);
  const hydrated = useCart((state) => state.hydrated);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState<Extract<PaymentStart, { ok: true }> | null>(null);

  if (!hydrated || lines.length === 0) return null;
  if (started) return <CardStep payment={started} />;

  return (
    <form
      className="mt-10 grid max-w-xl gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setPending(true);
        setError(null);
        void startPayment({
          customerEmail: String(data.get("email") ?? ""),
          name: String(data.get("name") ?? ""),
          addressLine1: String(data.get("address") ?? ""),
          city: String(data.get("city") ?? ""),
          postcode: String(data.get("postcode") ?? ""),
          country: "GB",
          lines: lines.map((line) => ({ sku: line.sku, qty: line.qty })),
        }).then((result) => {
          setPending(false);
          if (!result.ok) {
            setError(result.message);
            return;
          }
          setStarted(result);
        });
      }}
    >
      <h2 className="font-serif text-heading-3">Delivery</h2>
      <label className="grid gap-1 text-body-s">
        Name
        <input className={fieldClass} name="name" autoComplete="name" required />
      </label>
      <label className="grid gap-1 text-body-s">
        Email
        <input className={fieldClass} name="email" type="email" autoComplete="email" required />
      </label>
      <label className="grid gap-1 text-body-s">
        Address
        <input className={fieldClass} name="address" autoComplete="address-line1" required />
      </label>
      <label className="grid gap-1 text-body-s">
        City
        <input className={fieldClass} name="city" autoComplete="address-level2" required />
      </label>
      <label className="grid gap-1 text-body-s">
        Postcode
        <input className={fieldClass} name="postcode" autoComplete="postal-code" required />
      </label>
      <p className="text-body-s text-neutral-500">Shipping is not included in the product total.</p>
      {error ? <p role="alert">{error}</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Starting payment" : "Continue to card"}
      </Button>
    </form>
  );
}

function CardStep({ payment }: { payment: Extract<PaymentStart, { ok: true }> }) {
  const stripePromise = useMemo(() => loadStripe(payment.publishableKey), [payment.publishableKey]);
  return (
    <Elements stripe={stripePromise}>
      <CardFields payment={payment} />
    </Elements>
  );
}

function CardFields({ payment }: { payment: Extract<PaymentStart, { ok: true }> }) {
  const stripe = useStripe();
  const elements = useElements();
  const clear = useCart((state) => state.clear);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <form
      className="mt-10 grid max-w-xl gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        void confirmCard(stripe, elements, payment, setPending, setError, clear);
      }}
    >
      <h2 className="font-serif text-heading-3">Card</h2>
      <p className="text-body-s text-neutral-500">{payment.message}</p>
      <div className="rounded-sm border border-neutral-200 bg-neutral-0 px-3 py-4">
        <CardElement options={{ hidePostalCode: true }} />
      </div>
      {error ? <p role="alert">{error}</p> : null}
      <Button type="submit" disabled={pending || !stripe}>
        {pending ? "Paying" : "Pay"}
      </Button>
    </form>
  );
}

async function confirmCard(
  stripe: Stripe | null,
  elements: ReturnType<typeof useElements>,
  payment: Extract<PaymentStart, { ok: true }>,
  setPending: (value: boolean) => void,
  setError: (value: string | null) => void,
  clear: () => void,
) {
  const card = elements?.getElement(CardElement);
  if (!stripe || !card) return;
  setPending(true);
  setError(null);
  const result = await stripe.confirmCardPayment(payment.clientSecret, { payment_method: { card } });
  if (result.error) {
    setPending(false);
    setError(result.error.message ?? "The card was not confirmed. Check the payment status before trying again.");
    window.location.assign(`/checkout/complete?payment=${encodeURIComponent(payment.paymentId)}`);
    return;
  }
  clear();
  window.location.assign(`/checkout/complete?payment=${encodeURIComponent(payment.paymentId)}`);
}
