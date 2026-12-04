import Image from "next/image";

export function ShopImage({
  src,
  alt,
  sizes,
  priority = false,
  className = "",
}: {
  src: string | null;
  alt: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  const safe = sanityImage(src);
  if (!safe) {
    return <div aria-hidden="true" className={`absolute inset-0 bg-neutral-100 ${className}`} />;
  }

  return (
    <Image
      src={safe}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className}`}
    />
  );
}

export function sanityImage(src: string | null): string | null {
  if (!src) return null;
  try {
    return new URL(src).hostname === "cdn.sanity.io" ? src : null;
  } catch {
    return null;
  }
}
