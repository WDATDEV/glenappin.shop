import type { Metadata } from "next";

export function withCanonical(path: string, metadata: Metadata = {}): Metadata {
  return {
    ...metadata,
    alternates: { ...metadata.alternates, canonical: path },
  };
}

export function productOgImage(title: string, image: string | null): string {
  const params = new URLSearchParams({ title });
  if (image) params.set("image", image);
  return `/api/og?${params.toString()}`;
}
