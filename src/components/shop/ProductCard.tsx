import { ShopImage } from "@/components/shop/ShopImage";
import { Link } from "@/components/ui/Link";
import type { HomeProduct } from "@/lib/shop/assemble";
import { priceLabel, productUrl, stockBadge } from "@/lib/shop/product-view";

export function ProductCard({
  product,
  sizes = "(min-width: 768px) 25vw, 50vw",
  heading = "h3",
}: {
  product: HomeProduct;
  sizes?: string;
  heading?: "h2" | "h3";
}) {
  const badge = stockBadge(product);
  const hover = Boolean(product.hoverImageUrl);
  const imageAlt = product.imageAlt === product.name ? "" : product.imageAlt;

  return (
    <article className="flex flex-col">
      <Link href={productUrl(product)} className="no-underline hover:no-underline">
        <div className="group relative aspect-square overflow-hidden bg-neutral-100">
          <ShopImage
            src={product.imageUrl}
            alt={imageAlt}
            sizes={sizes}
            className={hover ? "transition-opacity duration-300 group-hover:opacity-0" : ""}
          />
          {hover ? (
            <ShopImage
              src={product.hoverImageUrl}
              alt=""
              sizes={sizes}
              className="opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          ) : null}
        </div>
        {heading === "h2" ? (
          <h2 className="mt-4 font-serif text-heading-4">{product.name}</h2>
        ) : (
          <h3 className="mt-4 font-serif text-heading-4">{product.name}</h3>
        )}
        <p className="mt-1 text-body-s text-neutral-500">{priceLabel(product.price, product.currency)}</p>
        {badge ? <p className="mt-1 text-body-xs tracking-[0.08em] uppercase">{badge}</p> : null}
      </Link>
    </article>
  );
}
