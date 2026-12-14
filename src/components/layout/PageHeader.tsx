import * as React from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";
import { TONE_ICON_CHIP, type SectionTone } from "@/components/ui/SectionCard";

type PageHeaderProps = {
  title: string;
  description?: string;
  icon: LucideIcon;
  tone?: SectionTone;
  backHref?: string;
  backLabel?: string;
  actions?: React.ReactNode;
  className?: string;
};

export function PageHeader({
  title,
  description,
  icon: Icon,
  tone = "brand",
  backHref,
  backLabel = "홈으로",
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn("mb-5 sm:mb-7", className)}>
      {backHref && (
        <Link
          href={backHref}
          className="mb-3 inline-flex items-center gap-1.5 rounded-lg text-[13px] font-semibold text-muted outline-none transition hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
        >
          <ArrowLeft className="h-4 w-4" />
          {backLabel}
        </Link>
      )}
      <div className="flex flex-wrap items-center gap-3 sm:gap-4">
        <span
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 ring-inset sm:h-12 sm:w-12",
            TONE_ICON_CHIP[tone]
          )}
        >
          <Icon className="h-5 w-5 sm:h-[22px] sm:w-[22px]" strokeWidth={2} />
        </span>
        <div className="min-w-0 flex-1">
          <h1 className="text-[21px] font-bold leading-tight tracking-tight text-ink sm:text-[26px]">
            {title}
          </h1>
          {description && (
            <p className="mt-1 text-[13px] leading-relaxed text-muted sm:text-[13.5px]">{description}</p>
          )}
        </div>
        {actions && <div className="flex w-full items-center gap-2 sm:w-auto">{actions}</div>}
      </div>
    </div>
  );
}
