import type { ElementType, ReactNode } from "react";

const gaps = {
  sm: "gap-2",
  md: "gap-4",
  lg: "gap-8",
  xl: "gap-12",
} as const;

export function Stack({
  as: Tag = "div",
  gap = "md",
  className = "",
  children,
}: {
  as?: ElementType;
  gap?: keyof typeof gaps;
  className?: string;
  children: ReactNode;
}) {
  return <Tag className={`flex flex-col ${gaps[gap]} ${className}`}>{children}</Tag>;
}
