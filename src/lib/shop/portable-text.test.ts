import { describe, expect, it } from "vitest";

import { groupPortableText, linkRel, plainPortableText } from "@/lib/shop/portable-text";

const privacy = [
  { _key: "h", _type: "block", style: "h2", children: [{ _key: "a", text: "What we keep", marks: [] }] },
  { _key: "h3", _type: "block", style: "h3", children: [{ _key: "a", text: "The short version", marks: [] }] },
  {
    _key: "q",
    _type: "block",
    style: "blockquote",
    children: [{ _key: "a", text: "Ask us before you assume.", marks: [] }],
  },
  { _key: "u1", _type: "block", listItem: "bullet", children: [{ _key: "a", text: "Your name", marks: [] }] },
  { _key: "u2", _type: "block", listItem: "bullet", children: [{ _key: "a", text: "Your order", marks: [] }] },
  { _key: "o1", _type: "block", listItem: "number", children: [{ _key: "a", text: "Read this page", marks: [] }] },
  {
    _key: "link",
    _type: "block",
    style: "normal",
    markDefs: [
      { _key: "in", _type: "link", href: "/contact" },
      { _key: "out", _type: "link", href: "https://www.gov.uk/" },
    ],
    children: [
      { _key: "a", text: "Write to ", marks: [] },
      { _key: "b", text: "the shop", marks: ["in"] },
      { _key: "c", text: " or read ", marks: [] },
      { _key: "d", text: "the public guidance", marks: ["out", "strong"] },
    ],
  },
  {
    _key: "img",
    _type: "image",
    alt: "Harris Tweed cloth",
    url: "https://cdn.sanity.io/images/demo/production/cloth.jpg",
  },
];

describe("portable text", () => {
  it("groups headings, quotes, lists, links, and images", () => {
    const groups = groupPortableText(privacy);
    expect(groups.map((group) => group.type)).toEqual([
      "h2",
      "h3",
      "blockquote",
      "ul",
      "ol",
      "paragraph",
      "image",
    ]);
    const list = groups[3];
    expect(list?.type === "ul" && list.items).toHaveLength(2);
    const paragraph = groups[5];
    expect(paragraph?.type === "paragraph" && paragraph.marks.map((mark) => mark.href)).toEqual([
      "/contact",
      "https://www.gov.uk/",
    ]);
    const image = groups[6];
    expect(image).toMatchObject({ type: "image", alt: "Harris Tweed cloth" });
  });

  it("treats site paths as internal links", () => {
    expect(linkRel("/contact")).toBeNull();
    expect(linkRel("/shipping#times")).toBeNull();
    expect(linkRel("https://www.gov.uk/")).toBe("noopener");
    expect(linkRel("//example.com")).toBe("noopener");
  });

  it("flattens text for descriptions", () => {
    expect(plainPortableText(privacy)).toContain("What we keep");
    expect(plainPortableText(privacy)).toContain("the shop");
  });
});
