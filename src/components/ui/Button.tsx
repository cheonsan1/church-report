import * as React from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "accent" | "outline" | "ghost" | "subtle" | "danger";
type Size = "sm" | "default" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function buttonVariants({
  variant = "primary",
  size = "default",
  className,
}: {
  variant?: Variant;
  size?: Size;
  className?: string;
} = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-semibold outline-none transition duration-150 focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:ring-offset-2 focus-visible:ring-offset-white disabled:pointer-events-none disabled:opacity-55 active:translate-y-px",
    {
      "bg-brand-800 text-white shadow-sm hover:bg-brand-900 hover:shadow-md": variant === "primary",
      "bg-accent-500 text-white shadow-sm hover:bg-accent-600 hover:shadow-md": variant === "accent",
      "border border-line bg-white text-ink-soft shadow-xs hover:border-line-strong hover:bg-canvas hover:text-ink":
        variant === "outline",
      "text-muted hover:bg-canvas hover:text-ink": variant === "ghost",
      "bg-brand-50 text-brand-800 hover:bg-brand-100": variant === "subtle",
      "border border-red-200 bg-white text-red-600 shadow-xs hover:border-red-300 hover:bg-red-50":
        variant === "danger",
      "h-9 px-3.5 text-[13px]": size === "sm",
      "h-11 px-5 text-sm": size === "default",
      "h-12 px-6 text-[15px]": size === "lg",
      "h-9 w-9": size === "icon",
    },
    className
  );
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "default", type = "button", ...props }, ref) => (
    <button ref={ref} type={type} className={buttonVariants({ variant, size, className })} {...props} />
  )
);
Button.displayName = "Button";

export { Button };
