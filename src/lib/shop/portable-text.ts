export type PortableSpan = {
  key: string;
  text: string;
  marks: string[];
};

export type PortableMark = {
  key: string;
  href: string;
};

export type PortableTextBlock = {
  key: string;
  spans: PortableSpan[];
  marks: PortableMark[];
};

type RichBlock = {
  key: string;
  spans: PortableSpan[];
  marks: PortableMark[];
};

export type PortableGroup =
  | ({ type: "paragraph" } & RichBlock)
  | ({ type: "h2" } & RichBlock)
  | ({ type: "h3" } & RichBlock)
  | ({ type: "blockquote" } & RichBlock)
  | { type: "ul"; key: string; items: PortableTextBlock[] }
  | { type: "ol"; key: string; items: PortableTextBlock[] }
  | { type: "image"; key: string; url: string | null; alt: string };

const blockStyles = {
  normal: "paragraph",
  h2: "h2",
  h3: "h3",
  blockquote: "blockquote",
} as const;

export function linkRel(href: string): "noopener" | null {
  if (href.startsWith("/") && !href.startsWith("//")) return null;
  return "noopener";
}

export function groupPortableText(value: unknown): PortableGroup[] {
  if (!Array.isArray(value)) return [];
  const groups: PortableGroup[] = [];
  let index = 0;
  while (index < value.length) {
    const block = value[index];
    if (isImage(block)) {
      groups.push({
        type: "image",
        key: blockKey(block, index),
        url: imageUrl(block),
        alt: stringField(block, "alt"),
      });
      index += 1;
      continue;
    }
    const listItem = listKind(block);
    if (listItem) {
      const items: PortableTextBlock[] = [];
      const start = index;
      while (index < value.length && listKind(value[index]) === listItem) {
        const item = asBlock(value[index], index);
        if (item) items.push(item);
        index += 1;
      }
      if (items.length > 0) {
        groups.push(
          listItem === "number"
            ? { type: "ol", key: `list-${start}`, items }
            : { type: "ul", key: `list-${start}`, items },
        );
      }
      continue;
    }
    const grouped = asBlock(block, index);
    if (grouped) {
      const style = blockStyles[styleOf(block)] ?? "paragraph";
      if (style === "h2") groups.push({ type: "h2", ...grouped });
      else if (style === "h3") groups.push({ type: "h3", ...grouped });
      else if (style === "blockquote") groups.push({ type: "blockquote", ...grouped });
      else groups.push({ type: "paragraph", ...grouped });
    }
    index += 1;
  }
  return groups;
}

export function plainPortableText(value: unknown): string {
  return groupPortableText(value)
    .flatMap((group) => {
      if (group.type === "image") return [];
      if (group.type === "ul") return group.items.map((item) => item.spans.map((span) => span.text).join(""));
      if (group.type === "ol") return group.items.map((item) => item.spans.map((span) => span.text).join(""));
      return [group.spans.map((span) => span.text).join("")];
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function asBlock(value: unknown, index: number): PortableTextBlock | null {
  if (!value || typeof value !== "object") return null;
  const spans = readSpans(value);
  if (spans.every((span) => span.text.length === 0)) return null;
  return { key: blockKey(value, index), spans, marks: readMarks(value) };
}

function readSpans(value: object): PortableSpan[] {
  if (!("children" in value) || !Array.isArray(value.children)) return [];
  return value.children.flatMap((child, index) => {
    if (!child || typeof child !== "object") return [];
    const text = "text" in child && typeof child.text === "string" ? child.text : "";
    const rawMarks: unknown[] = "marks" in child && Array.isArray(child.marks) ? child.marks : [];
    const marks = rawMarks.filter((mark): mark is string => typeof mark === "string");
    return [{ key: blockKey(child, index), text, marks }];
  });
}

function readMarks(value: object): PortableMark[] {
  const defs: unknown[] = "markDefs" in value && Array.isArray(value.markDefs) ? value.markDefs : [];
  return defs.flatMap((mark, index) => {
    if (!mark || typeof mark !== "object" || !("href" in mark) || typeof mark.href !== "string") return [];
    const href = mark.href.trim();
    if (!href) return [];
    return [{ key: blockKey(mark, index), href }];
  });
}

function isImage(value: unknown): value is object {
  return Boolean(value && typeof value === "object" && "_type" in value && value._type === "image");
}

function imageUrl(value: object): string | null {
  const direct = stringField(value, "url");
  if (direct) return direct;
  if (!("asset" in value) || !value.asset || typeof value.asset !== "object") return null;
  return "url" in value.asset && typeof value.asset.url === "string" ? value.asset.url : null;
}

function listKind(value: unknown): "bullet" | "number" | null {
  if (!value || typeof value !== "object" || !("listItem" in value)) return null;
  if (value.listItem === "bullet" || value.listItem === "number") return value.listItem;
  return null;
}

function styleOf(value: unknown): keyof typeof blockStyles | "normal" {
  if (!value || typeof value !== "object" || !("style" in value)) return "normal";
  if (value.style === "h2" || value.style === "h3" || value.style === "blockquote" || value.style === "normal") {
    return value.style;
  }
  return "normal";
}

function stringField(value: object, key: string): string {
  if (!(key in value)) return "";
  const field = (value as Record<string, unknown>)[key];
  return typeof field === "string" ? field.trim() : "";
}

function blockKey(value: object, index: number): string {
  if ("_key" in value && typeof value._key === "string" && value._key.trim()) return value._key;
  return `block-${index}`;
}
