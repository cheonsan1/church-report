import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => (
    <input
      ref={ref}
      type={type}
      className={cn(
        "flex h-11 w-full min-w-0 rounded-xl border border-line bg-white px-3.5 text-sm text-ink shadow-xs outline-none transition",
        "placeholder:text-faint",
        "hover:border-line-strong",
        "focus-visible:border-brand-400 focus-visible:ring-4 focus-visible:ring-brand-500/12",
        "disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted disabled:opacity-70",
        "aria-[invalid=true]:border-red-300 aria-[invalid=true]:focus-visible:ring-red-500/15",
        "file:border-0 file:bg-transparent file:text-sm file:font-medium",
        className
      )}
      {...props}
    />
  )
);
Input.displayName = "Input";

export { Input };
