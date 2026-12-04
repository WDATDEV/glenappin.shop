import "server-only";

import { unstable_cache } from "next/cache";

import { prisma } from "@/lib/db";

export type ShopColumn = {
  title: string;
  href: string;
  links: { label: string; href: string }[];
};

export function groupCategories(paths: string[]): ShopColumn[] {
  const groups = new Map<string, { label: string; path: string }[]>();

  for (const raw of paths) {
    const parts = raw
      .split("/")
      .map((part) => part.trim())
      .filter(Boolean);
    if (parts.length === 0) continue;
    const top = parts[0] ?? "";
    const children = groups.get(top) ?? [];
    if (parts.length > 1) {
      children.push({ label: parts.slice(1).join(" / "), path: parts.join(" / ") });
    }
    groups.set(top, children);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([title, children]) => ({
      title,
      href: shopHref(title),
      links: children
        .sort((a, b) => a.label.localeCompare(b.label))
        .map((child) => ({ label: child.label, href: shopHref(child.path) })),
    }));
}

function shopHref(category: string): string {
  return `/shop?category=${encodeURIComponent(category)}`;
}

async function readCategoryPaths(): Promise<string[]> {
  const rows = await prisma.product.findMany({
    where: { status: "ACTIVE", category: { not: null } },
    distinct: ["category"],
    select: { category: true },
    orderBy: { category: "asc" },
  });
  return rows.flatMap((row) => (row.category ? [row.category] : []));
}

export const getCategoryTree = unstable_cache(readCategoryPaths, ["shop-categories"], {
  revalidate: 300,
  tags: ["catalog:categories"],
});

export async function getShopColumns(): Promise<ShopColumn[]> {
  try {
    return groupCategories(await getCategoryTree());
  } catch (error) {
    console.info(
      "Category tree unavailable",
      error instanceof Error ? error.message : "failed",
    );
    return [];
  }
}
