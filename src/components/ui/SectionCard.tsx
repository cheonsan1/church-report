import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type SectionTone = "brand" | "accent" | "sage" | "warn" | "neutral";

export const TONE_ICON_CHIP: Record<SectionTone, string> = {
  brand: "bg-brand-50 text-brand-700 ring-brand-100",
  accent: "bg-accent-50 text-accent-600 ring-accent-100",
  sage: "bg-sage-50 text-sage-600 ring-sage-100",
  warn: "bg-warn-50 text-warn-600 ring-warn-100",
  neutral: "bg-canvas text-muted ring-line",
};

type SectionCardProps = {
  icon: LucideIcon;
  title: string;
  description?: string;
  step?: string;
  tone?: SectionTone;
  action?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
};

/** One idea per card: icon + title, hairline rule, then the fields. */
export function SectionCard({
  icon: Icon,
  title,
  description,
  step,
  tone = "brand",
  action,
  className,
  bodyClassName,
  children,
}: SectionCardProps) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-2xl border border-line bg-surface shadow-card",
        className
      )}
    >
      <header className="flex items-start gap-3 border-b border-line-soft px-4 py-3.5 sm:px-6 sm:py-4">
        <span
          className={cn(
            "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset",
            TONE_ICON_CHIP[tone]
          )}
        >
          <Icon className="h-[17px] w-[17px]" strokeWidth={2.1} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {step && (
              <span className="text-2xs font-bold tracking-[0.16em] text-faint">{step}</span>
            )}
            <h2 className="text-[15px] font-bold tracking-tight text-ink">{title}</h2>
          </div>
          {description && (
            <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{description}</p>
          )}
        </div>
        {action && <div className="shrink-0 self-center">{action}</div>}
      </header>
      <div className={cn("px-4 py-4 sm:px-6 sm:py-5", bodyClassName)}>{children}</div>
    </section>
  );
}
