"use client";

import { Button } from "@/components/ui/Button";
import { Container } from "@/components/ui/Container";
import { Link } from "@/components/ui/Link";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Container className="py-24">
      <p className="text-body-xs font-semibold tracking-[0.18em] uppercase text-neutral-500">Glen Appin</p>
      <h1 className="mt-4 font-serif text-heading-1">Something went wrong</h1>
      <p className="mt-4 max-w-xl text-body-l text-neutral-500">
        The shop could not finish loading this page.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <Button onClick={reset}>Try again</Button>
        <Link href="/" className="inline-flex min-h-11 items-center">
          Back to the shop
        </Link>
      </div>
    </Container>
  );
}
