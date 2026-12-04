"use client";

import { useState } from "react";

import { ShopImage } from "@/components/shop/ShopImage";

export function ProductGallery({
  images,
}: {
  images: { url: string | null; alt: string }[];
}) {
  const [active, setActive] = useState(0);
  const current = images[Math.min(active, images.length - 1)] ?? images[0];
  if (!current) return null;

  return (
    <div>
      <div className="relative aspect-square overflow-hidden bg-neutral-100">
        <ShopImage
          src={current.url}
          alt={current.alt}
          sizes="(min-width: 768px) 50vw, 100vw"
          priority={active === 0}
        />
      </div>
      {images.length > 1 ? (
        <ul className="mt-4 flex gap-3">
          {images.map((image, index) => {
            const selected = index === active;
            return (
              <li key={`${image.url ?? "placeholder"}-${index}`}>
                <button
                  type="button"
                  className={`relative h-16 w-16 overflow-hidden bg-neutral-100 ${selected ? "outline outline-2 outline-offset-2 outline-neutral-950" : ""}`}
                  aria-current={selected ? "true" : undefined}
                  aria-label={`Show image ${index + 1}`}
                  onClick={() => setActive(index)}
                >
                  <ShopImage src={image.url} alt="" sizes="64px" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}
