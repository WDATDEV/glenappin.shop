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
  const safe = displayImage(src);
  if (!safe) {
    return <div aria-hidden="true" className={`absolute inset-0 bg-neutral-100 ${className}`} />;
  }

  if (safe.kind === "external") {
    return (
      // CRM attribute images are absolute URLs on hosts chosen by the catalogue.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={safe.src} alt={alt} className={`absolute inset-0 h-full w-full object-cover ${className}`} />
    );
  }

  return (
    <Image
      src={safe.src}
      alt={alt}
      fill
      sizes={sizes}
      priority={priority}
      className={`object-cover ${className}`}
    />
  );
}

export function sanityImage(src: string | null): string | null {
  const image = displayImage(src);
  return image?.kind === "local" || image?.kind === "sanity" ? image.src : image?.kind === "external" ? image.src : null;
}

function displayImage(src: string | null): { kind: "local" | "sanity" | "external"; src: string } | null {
  if (!src) return null;
  if (src.startsWith("/") && !src.startsWith("//")) return { kind: "local", src };
  try {
    const url = new URL(src);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    if (url.hostname === "cdn.sanity.io") return { kind: "sanity", src };
    return { kind: "external", src };
  } catch {
    return null;
  }
}
