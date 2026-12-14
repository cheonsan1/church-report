import * as React from "react";
import { TriangleAlert, Info } from "lucide-react";
import { cn } from "@/lib/utils";

type AlertTone = "error" | "info" | "warn";

const TONES: Record<AlertTone, { wrap: string; icon: string; title: string }> = {
  error: {
    wrap: "border-red-200 bg-red-50 text-red-900",
    icon: "text-red-500",
    title: "text-red-900",
  },
  info: {
    wrap: "border-brand-100 bg-brand-50 text-brand-900",
    icon: "text-brand-500",
    title: "text-brand-900",
  },
  warn: {
    wrap: "border-warn-100 bg-warn-50 text-warn-700",
    icon: "text-warn-600",
    title: "text-warn-700",
  },
};

export function Alert({
  tone = "error",
  title,
  children,
  className,
}: {
  tone?: AlertTone;
  title: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const toneClass = TONES[tone];
  const Icon = tone === "info" ? Info : TriangleAlert;
  return (
    <div role="alert" className={cn("flex gap-3 rounded-2xl border p-3.5 sm:p-4", toneClass.wrap, className)}>
      <Icon className={cn("mt-0.5 h-[18px] w-[18px] shrink-0", toneClass.icon)} strokeWidth={2.1} />
      <div className="min-w-0">
        <p className={cn("text-[13px] font-semibold", toneClass.title)}>{title}</p>
        {children ? <div className="mt-0.5 text-[12.5px] leading-relaxed">{children}</div> : null}
      </div>
    </div>
  );
}
