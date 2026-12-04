import { Link } from "@/components/ui/Link";
import type { ShopColumn } from "@/lib/catalog/categories";

export function MegaMenu({
  id,
  columns,
}: {
  id: string;
  columns: ShopColumn[];
}) {
  const items =
    columns.length > 0
      ? columns
      : [{ title: "Shop", href: "/shop", links: [{ label: "All products", href: "/shop" }] }];

  return (
    <div id={id} className="border-t border-neutral-200 bg-neutral-0 shadow-sm">
      <div className="mx-auto grid w-full max-w-container gap-8 px-gutter py-10 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((column) => (
          <div key={column.title}>
            <Link
              href={column.href}
              className="font-serif text-heading-4 text-neutral-950 no-underline hover:underline"
            >
              {column.title}
            </Link>
            {column.links.length > 0 ? (
              <ul className="mt-4 flex flex-col gap-2">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="text-body-s text-neutral-500 no-underline hover:text-neutral-950">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}
