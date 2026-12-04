import { defineArrayMember, defineField, defineType } from "sanity";

export const collection = defineType({
  name: "collection",
  title: "Collection",
  type: "document",
  fields: [
    defineField({
      name: "slug",
      type: "string",
      description: "URL slug, for example harris-tweed.",
      validation: (rule) =>
        rule.required().custom(async (value, context) => {
          if (!value) return true;
          const id = context.document?._id?.replace(/^drafts\./, "") ?? "";
          const count = await context
            .getClient({ apiVersion: "2026-12-03" })
            .fetch<number>(
              `count(*[_type == "collection" && slug == $slug && !(_id in [$id, $draft])])`,
              { slug: value, id, draft: `drafts.${id}` },
            );
          return count === 0 || "This slug is already used";
        }),
    }),
    defineField({
      name: "title",
      type: "string",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "description",
      type: "text",
      rows: 3,
    }),
    defineField({
      name: "skus",
      type: "array",
      description: "ERP SKUs, in the order they should appear.",
      of: [
        defineArrayMember({
          type: "string",
          validation: (rule) => rule.required(),
        }),
      ],
    }),
    defineField({
      name: "seo",
      type: "seo",
    }),
  ],
  preview: {
    select: { title: "title", subtitle: "slug" },
  },
});
