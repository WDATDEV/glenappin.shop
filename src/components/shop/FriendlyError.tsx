"use client";

import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";

export function FriendlyError({
  heading,
  message,
  reset,
}: {
  heading: string;
  message: string;
  reset: () => void;
}) {
  return (
    <Container className="py-24">
      <p className="text-body-xs font-semibold tracking-[0.18em] text-neutral-500 uppercase">Glen Appin</p>
      <h1 className="mt-4 font-serif text-heading-1">{heading}</h1>
      <p className="mt-4 max-w-xl text-body-l text-neutral-500">{message}</p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Button onClick={reset}>Try again</Button>
        <Link href="/" className="inline-flex min-h-11 items-center">
          Back to the shop
        </Link>
      </div>
    </Container>
  );
}
