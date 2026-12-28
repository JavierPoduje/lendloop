import type { ButtonHTMLAttributes } from "react";

export type ButtonVariant = "primary" | "secondary" | "quiet" | "danger";
type Options = { variant?: ButtonVariant; size?: "md" | "sm"; block?: boolean };

const base =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap border font-text font-semibold transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:cursor-default disabled:opacity-55";
const variants: Record<ButtonVariant, string> = {
  primary: "border-transparent bg-moss text-on-moss enabled:hover:bg-moss-hover",
  secondary: "border-line-control bg-surface text-ink enabled:hover:bg-surface-sunken",
  quiet: "border-transparent bg-transparent text-ink-muted enabled:hover:bg-surface-sunken enabled:hover:text-ink",
  danger: "border-transparent bg-transparent text-brick enabled:hover:bg-brick-tint enabled:hover:text-brick-ink",
};
const sizes = { md: "h-control rounded-md px-4 text-control", sm: "h-8 rounded-sm px-3 text-sm" };

// For a Link that should look like a button: <Link className={buttonClass({ variant: "secondary" })}>.
export function buttonClass({ variant = "secondary", size = "md", block = false }: Options = {}): string {
  return `${base} ${variants[variant]} ${sizes[size]}${block ? " w-full" : ""}`;
}

// One primary per row, card or form. Buttons are rounded rectangles; pills are reserved for status.
export default function Button({
  variant,
  size,
  block,
  className,
  type = "button",
  ...props
}: Options & ButtonHTMLAttributes<HTMLButtonElement>) {
  const classes = buttonClass({ variant, size, block });
  return <button type={type} className={className ? `${classes} ${className}` : classes} {...props} />;
}
