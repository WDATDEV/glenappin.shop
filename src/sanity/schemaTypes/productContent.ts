import { defineArrayMember, defineField, defineType } from "sanity";

import { portableTextMembers } from "./shared";

const apiVersion = "2026-12-03";

async function isUnique(
  field: "sku" | "slug",
  value: string | undefined,
  context: {
    document?: { _id?: string };
    getClient: (options: { apiVersion: string }) => {
      fetch: (query: string, params: Record<string, string>) => Promise<number>;
    };
  },
): Promise<true | string> {
  if (!value) return true;
  const id = context.document?._id?.replace(/^drafts\./, "") ?? "";
  const count = await context
    .getClient({ apiVersion })
    .fetch(
      `count(*[_type == "productContent" && ${field} == $value && !(_id in [$id, $draft])])`,
      { value, id, draft: `drafts.${id}` },
    );
  return count === 0 || `This ${field} is already used`;
}

export const productContent = defineType({
  name: "productContent",
  title: "Product content",
  type: "document",
  fields: [
    defineField({
      name: "sku",
      type: "string",
      description: "ERP SKU. The shop reads price and stock from Postgres, not from here.",
      validation: (rule) =>
        rule.required().custom(async (value, context) => isUnique("sku", value, context)),
    }),
    defineField({
      name: "slug",
      type: "string",
      description: "Must match the slug stored in Postgres.",
      validation: (rule) =>
        rule.required().custom(async (value, context) => isUnique("slug", value, context)),
    }),
    defineField({
      name: "title",
      type: "string",
      description: "Optional display title. The ERP name is used when this is empty.",
    }),
    defineField({
      name: "shortDescription",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "longDescription",
      type: "array",
      of: portableTextMembers,
    }),
    defineField({
      name: "images",
      type: "array",
      of: [
        defineArrayMember({
          type: "image",
          options: { hotspot: true },
          fields: [
            defineField({
              name: "alt",
              type: "string",
              title: "Alt text",
            }),
          ],
        }),
      ],
      validation: (rule) =>
        rule.custom((images) => {
          const first = images?.[0] as { alt?: string } | undefined;
          if (images?.length && !first?.alt?.trim()) {
            return "The first image needs alt text";
          }
          return true;
        }),
    }),
    defineField({
      name: "variantGroup",
      type: "string",
      description:
        "Parent grouping for variants. The ERP product feed does not include parent or child links.",
    }),
    defineField({
      name: "seo",
      type: "seo",
    }),
    defineField({
      name: "featured",
      type: "boolean",
      initialValue: false,
    }),
    defineField({
      name: "relatedSkus",
      type: "array",
      of: [{ type: "string" }],
    }),
  ],
  preview: {
    select: { title: "title", sku: "sku", media: "images.0" },
    prepare({ title, sku, media }) {
      return { title: title || sku || "Product", subtitle: sku, media };
    },
  },
});
