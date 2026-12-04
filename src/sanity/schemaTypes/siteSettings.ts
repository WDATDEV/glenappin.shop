import { defineArrayMember, defineField, defineType } from "sanity";

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  fields: [
    defineField({
      name: "announcement",
      title: "Announcement bar",
      type: "string",
    }),
    defineField({
      name: "footerColumns",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({
              name: "title",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "links",
              type: "array",
              of: [
                defineArrayMember({
                  type: "object",
                  fields: [
                    defineField({
                      name: "label",
                      type: "string",
                      validation: (rule) => rule.required(),
                    }),
                    defineField({
                      name: "href",
                      type: "string",
                      validation: (rule) => rule.required(),
                    }),
                  ],
                }),
              ],
            }),
          ],
          preview: { select: { title: "title" } },
        }),
      ],
    }),
    defineField({
      name: "socialLinks",
      type: "array",
      of: [
        defineArrayMember({
          type: "object",
          fields: [
            defineField({
              name: "label",
              type: "string",
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "url",
              type: "url",
              validation: (rule) => rule.required(),
            }),
          ],
          preview: { select: { title: "label", subtitle: "url" } },
        }),
      ],
    }),
    defineField({
      name: "contactEmail",
      type: "string",
      validation: (rule) => rule.email(),
    }),
    defineField({
      name: "vatNumber",
      title: "VAT number",
      type: "string",
    }),
    defineField({
      name: "trustItems",
      title: "Trust strip",
      type: "array",
      description: "Up to four labels, in order: authenticity, delivery, returns, support.",
      of: [{ type: "string" }],
      validation: (rule) => rule.max(4),
    }),
    defineField({
      name: "deliveryNote",
      title: "Delivery",
      type: "text",
      rows: 3,
      description: "Shown in the product accordion.",
    }),
    defineField({
      name: "returnsNote",
      title: "Returns",
      type: "text",
      rows: 3,
      description: "Shown in the product accordion.",
    }),
    defineField({
      name: "materialsNote",
      title: "Materials",
      type: "text",
      rows: 3,
      description: "Shown in the product accordion.",
    }),
  ],
  preview: {
    prepare() {
      return { title: "Site settings" };
    },
  },
});
