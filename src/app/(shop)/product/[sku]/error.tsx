"use client";

import { FriendlyError } from "@/components/shop/FriendlyError";

export default function ProductError({ reset }: { error: Error; reset: () => void }) {
  return (
    <FriendlyError
      heading="The catalogue could not be loaded"
      message="The CRM did not return this product. Try again in a moment."
      reset={reset}
    />
  );
}
