import { defineField, defineType } from "sanity";

export const categoryContent = defineType({
  name: "categoryContent",
  title: "Category content",
  type: "document",
  fields: [
    defineField({
      name: "path",
      type: "string",
      description: "Matches the ERP category path exactly, for example Clothing / T-shirts.",
      validation: (rule) =>
        rule.required().custom(async (value, context) => {
          if (!value) return true;
          const id = context.document?._id?.replace(/^drafts\./, "") ?? "";
          const count = await context
            .getClient({ apiVersion: "2026-12-03" })
            .fetch<number>(
              `count(*[_type == "categoryContent" && path == $path && !(_id in [$id, $draft])])`,
              { path: value, id, draft: `drafts.${id}` },
            );
          return count === 0 || "This category path is already used";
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
      rows: 4,
    }),
    defineField({
      name: "heroImage",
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
    defineField({
      name: "seo",
      type: "seo",
    }),
  ],
  preview: {
    select: { title: "title", subtitle: "path", media: "heroImage" },
  },
});
