import type { ButtonHTMLAttributes } from "react";

const variants = {
  primary:
    "bg-primary text-neutral-950 hover:bg-primary-deep",
  secondary:
    "border border-neutral-950 bg-transparent text-neutral-950 hover:bg-neutral-950 hover:text-neutral-0",
  icon: "bg-transparent text-current hover:bg-neutral-50",
} as const;

const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
}) {
  const shape =
    variant === "icon"
      ? "inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-sm"
      : "inline-flex min-h-11 items-center justify-center rounded-sm px-5 py-2 text-body-xs font-semibold tracking-[0.14em] uppercase";

  return (
    <button type={type} className={`${shape} ${focus} ${variants[variant]} ${className}`} {...props} />
  );
}
