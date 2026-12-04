"use client";

import { FriendlyError } from "@/components/shop/FriendlyError";

export default function CategoryError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  void error;
  return (
    <FriendlyError
      heading="This category could not be loaded"
      message="The category page did not finish loading. You can try again, or go back to the shop."
      reset={reset}
    />
  );
}