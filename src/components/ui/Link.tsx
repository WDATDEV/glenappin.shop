import NextLink from "next/link";
import type { ComponentProps } from "react";

const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function Link({
  className = "",
  ...props
}: ComponentProps<typeof NextLink>) {
  return (
    <NextLink
      className={`rounded-sm underline-offset-4 hover:underline ${focus} ${className}`}
      {...props}
    />
  );
}
