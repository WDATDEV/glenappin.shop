import { defineArrayMember, defineField, defineType } from "sanity";

export const portableText = defineArrayMember({
  type: "block",
  styles: [
    { title: "Normal", value: "normal" },
    { title: "Heading", value: "h2" },
    { title: "Subheading", value: "h3" },
    { title: "Quote", value: "blockquote" },
  ],
  lists: [
    { title: "Bullet", value: "bullet" },
    { title: "Numbered", value: "number" },
  ],
  marks: {
    decorators: [
      { title: "Strong", value: "strong" },
      { title: "Emphasis", value: "em" },
    ],
    annotations: [
      {
        name: "link",
        type: "object",
        title: "Link",
        fields: [
          defineField({
            name: "href",
            type: "string",
            description: "A site path such as /contact, or a full https address.",
            validation: (rule) => rule.required(),
          }),
        ],
      },
    ],
  },
});

export const portableTextImage = defineArrayMember({
  type: "image",
  options: { hotspot: true },
  fields: [
    defineField({
      name: "alt",
      type: "string",
      title: "Alt text",
    }),
  ],
});

export const portableTextMembers = [portableText, portableTextImage];

export const seoFields = [
  defineField({
    name: "title",
    type: "string",
    description: "Shown in the browser tab and search results.",
  }),
  defineField({
    name: "description",
    type: "text",
    rows: 3,
  }),
  defineField({
    name: "ogImage",
    type: "image",
    options: { hotspot: true },
  }),
];

export const seo = defineType({
  name: "seo",
  title: "SEO",
  type: "object",
  fields: seoFields,
});
