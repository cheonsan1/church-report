import * as React from "react";
import { cn } from "@/lib/utils";

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>;

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[7.5rem] w-full resize-y rounded-xl border border-line bg-white px-3.5 py-3 text-sm leading-relaxed text-ink shadow-xs outline-none transition",
      "placeholder:text-faint",
      "hover:border-line-strong",
      "focus-visible:border-brand-400 focus-visible:ring-4 focus-visible:ring-brand-500/12",
      "disabled:cursor-not-allowed disabled:bg-canvas disabled:opacity-70",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";

export { Textarea };
