import { defineField, defineType } from "sanity";

import { portableTextMembers } from "./shared";

export const page = defineType({
  name: "page",
  title: "Page",
  type: "document",
  fields: [
    defineField({
      name: "slug",
      type: "string",
      description: "URL slug, for example about, shipping, returns, or contact.",
      validation: (rule) =>
        rule.required().custom(async (value, context) => {
          if (!value) return true;
          const id = context.document?._id?.replace(/^drafts\./, "") ?? "";
          const count = await context
            .getClient({ apiVersion: "2026-12-03" })
            .fetch<number>(
              `count(*[_type == "page" && slug == $slug && !(_id in [$id, $draft])])`,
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
      name: "subhead",
      type: "text",
      rows: 3,
      description: "Short line under the hero headline. Used on the home page.",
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
      name: "editorial",
      type: "text",
      rows: 5,
      description: "Paragraph beside the editorial image on the home page.",
    }),
    defineField({
      name: "editorialImage",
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
      name: "body",
      type: "array",
      of: portableTextMembers,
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
