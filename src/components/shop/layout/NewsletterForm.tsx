"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/Button";
import { subscribeNewsletter } from "@/components/shop/layout/newsletter";

export function NewsletterForm({ id = "newsletter-email" }: { id?: string }) {
  const [state, action, pending] = useActionState(subscribeNewsletter, null);

  if (state?.ok) {
    return <p role="status">Thank you. You are on the list.</p>;
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <label htmlFor={id} className="text-body-s">
        Email address
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id={id}
          name="email"
          type="email"
          autoComplete="email"
          required
          placeholder="you@example.com"
          className="min-h-11 w-full rounded-sm border border-neutral-200 bg-neutral-0 px-3 text-neutral-950 placeholder:text-neutral-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        />
        <Button type="submit" disabled={pending}>
          {pending ? "Sending" : "Subscribe"}
        </Button>
      </div>
      {state && !state.ok ? (
        <p role="alert" className="text-body-s">
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
