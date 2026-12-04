import Image from "next/image";
import type { ReactNode } from "react";

import { sanityImage } from "@/components/shop/ShopImage";
import { Link } from "@/components/ui/Link";
import { groupPortableText, linkRel, type PortableSpan, type PortableTextBlock } from "@/lib/shop/portable-text";

export function PortableText({ value }: { value: unknown }) {
  const groups = groupPortableText(value);
  if (groups.length === 0) return null;
  return (
    <div className="max-w-xl space-y-4 text-body-m text-neutral-500">
      {groups.map((group) => {
        if (group.type === "h2") {
          return (
            <h2 key={group.key} className="font-serif text-heading-3 text-neutral-950">
              {renderSpans(group)}
            </h2>
          );
        }
        if (group.type === "h3") {
          return (
            <h3 key={group.key} className="font-serif text-heading-4 text-neutral-950">
              {renderSpans(group)}
            </h3>
          );
        }
        if (group.type === "blockquote") {
          return (
            <blockquote key={group.key} className="border-l-2 border-neutral-200 pl-4 italic text-neutral-950">
              {renderSpans(group)}
            </blockquote>
          );
        }
        if (group.type === "ul") {
          return (
            <ul key={group.key} className="list-disc space-y-2 pl-5">
              {group.items.map((item) => (
                <li key={item.key}>{renderSpans(item)}</li>
              ))}
            </ul>
          );
        }
        if (group.type === "ol") {
          return (
            <ol key={group.key} className="list-decimal space-y-2 pl-5">
              {group.items.map((item) => (
                <li key={item.key}>{renderSpans(item)}</li>
              ))}
            </ol>
          );
        }
        if (group.type === "image") {
          const src = sanityImage(group.url);
          if (!src) return null;
          return (
            <figure key={group.key} className="relative aspect-[4/3] overflow-hidden bg-neutral-100">
              <Image src={src} alt={group.alt} fill sizes="(min-width: 768px) 36rem, 100vw" className="object-cover" />
            </figure>
          );
        }
        return <p key={group.key}>{renderSpans(group)}</p>;
      })}
    </div>
  );
}

function renderSpans(block: PortableTextBlock): ReactNode {
  return block.spans.map((span) => renderSpan(span, block));
}

function renderSpan(span: PortableSpan, block: PortableTextBlock): ReactNode {
  let node: ReactNode = span.text;
  if (span.marks.includes("strong")) node = <strong className="font-semibold text-neutral-950">{node}</strong>;
  if (span.marks.includes("em")) node = <em>{node}</em>;
  const mark = block.marks.find((item) => span.marks.includes(item.key));
  if (!mark) return <span key={span.key}>{node}</span>;
  const rel = linkRel(mark.href);
  if (!rel) {
    return (
      <Link key={span.key} href={mark.href}>
        {node}
      </Link>
    );
  }
  return (
    <a
      key={span.key}
      href={mark.href}
      rel={rel}
      target="_blank"
      className="rounded-sm underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      {node}
    </a>
  );
}
