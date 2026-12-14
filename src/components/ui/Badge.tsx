import * as React from "react";
import { cn } from "@/lib/utils";

export type BadgeTone = "brand" | "accent" | "sage" | "warn" | "neutral" | "success";

const TONE_CLASSES: Record<BadgeTone, string> = {
  brand: "bg-brand-50 text-brand-700 ring-brand-100",
  accent: "bg-accent-50 text-accent-700 ring-accent-100",
  sage: "bg-sage-50 text-sage-700 ring-sage-100",
  warn: "bg-warn-50 text-warn-700 ring-warn-100",
  neutral: "bg-canvas text-muted ring-line",
  success: "bg-success-50 text-success-700 ring-success-100",
};

export function Badge({
  tone = "neutral",
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-semibold ring-1 ring-inset",
        TONE_CLASSES[tone],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
