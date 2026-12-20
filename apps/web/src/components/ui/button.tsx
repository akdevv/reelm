import { Children, cloneElement, isValidElement, type ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/cn";

const BASE =
  "inline-flex flex-none cursor-pointer items-center justify-center gap-2 rounded-sm text-[13px] whitespace-nowrap outline-none transition-[color,background-color,border-color,box-shadow,filter,scale] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none";

/** Lit from above: a highlight on top, a shade below, and a short shadow. */
const VARIANTS = {
  primary:
    "bg-accent bg-linear-to-b from-white/16 to-white/0 font-medium text-accent-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.3),inset_0_-1px_0_rgb(0_0_0/0.16),0_1px_2px_rgb(0_0_0/0.3)] hover:brightness-[1.06]",
  secondary:
    "bg-raised bg-linear-to-b from-ink/6 to-ink/0 text-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.06),0_1px_2px_rgb(0_0_0/0.25)] hover:brightness-110",
  outline:
    "border border-line bg-surface/70 bg-linear-to-b from-ink/5 to-ink/0 text-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.05),0_1px_2px_rgb(0_0_0/0.25)] hover:border-ink/15 hover:bg-raised/70 light:shadow-[0_1px_2px_rgb(0_0_0/0.06)]",
  inverse:
    "bg-ink font-medium text-canvas shadow-[inset_0_-1px_0_rgb(0_0_0/0.12),0_1px_2px_rgb(0_0_0/0.3)] hover:bg-ink/90",
  ghost: "text-ink-2 hover:bg-raised/50 hover:text-ink",
  danger: "bg-danger text-accent-ink hover:brightness-110",
  link: "text-accent-text underline-offset-4 hover:underline",
} as const;

const button = cva(BASE, {
  variants: {
    variant: VARIANTS,
    size: {
      sm: "h-9 px-3.5",
      md: "h-10 px-4.5",
      lg: "h-11 px-6 text-[14px]",
      "icon-sm": "size-9",
      icon: "size-10",
    },
  },
  // A link has no box at any size.
  compoundVariants: [{ variant: "link", class: "h-auto px-0" }],
  defaultVariants: { variant: "primary", size: "md" },
});

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof button> & {
    /** Style the single child (a Link or <a>) as the button instead. */
    asChild?: boolean;
  };

export function Button({
  variant,
  size,
  className,
  asChild,
  type = "button",
  children,
  ...rest
}: ButtonProps) {
  const classes = cn(button({ variant, size }), className);

  if (asChild) {
    const child = Children.only(children);
    if (!isValidElement<{ className?: string }>(child)) return null;

    return cloneElement(child, {
      ...rest,
      className: cn(classes, child.props.className),
    } as Partial<{ className: string }>);
  }

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
