import { Children, cloneElement, isValidElement } from "react";
import type { ComponentProps } from "react";

const BASE =
  "inline-flex flex-none items-center justify-center gap-2 rounded-sm text-[13px] whitespace-nowrap outline-none transition-[color,background-color,border-color,filter,transform] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-accent/50 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none";

const VARIANTS = {
  primary: "bg-accent text-accent-ink hover:brightness-110",
  secondary: "bg-raised text-ink hover:bg-line",
  outline: "border border-line text-ink-2 hover:bg-raised/50 hover:text-ink",
  ghost: "text-ink-2 hover:bg-raised/50 hover:text-ink",
  danger: "bg-danger text-accent-ink hover:brightness-110",
} as const;

const SIZES = {
  sm: "h-8 px-3",
  md: "h-10 px-5",
  lg: "h-11 px-6 text-[14px]",
  icon: "size-9",
} as const;

type Props = ComponentProps<"button"> & {
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
  asChild?: boolean;
};

const cx = (...parts: (string | undefined)[]) => parts.filter(Boolean).join(" ");

export function Button({
  variant = "primary",
  size = "md",
  className,
  asChild,
  type = "button",
  children,
  ...rest
}: Props) {
  const classes = cx(BASE, VARIANTS[variant], SIZES[size], className);

  // An <a> inside a <button> is invalid, so the child becomes the button.
  if (asChild) {
    const child = Children.only(children);
    if (!isValidElement<{ className?: string }>(child)) return null;

    return cloneElement(child, {
      ...rest,
      className: cx(classes, child.props.className),
    } as Partial<{ className: string }>);
  }

  return (
    <button type={type} className={classes} {...rest}>
      {children}
    </button>
  );
}
