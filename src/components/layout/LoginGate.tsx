"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Lock } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

type LoginGateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  placeholder: string;
  submitLabel: string;
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: (event: React.FormEvent) => void;
  isLoading?: boolean;
  footnote?: string;
};

/** Shared password gate for 대시보드 / 보고서 조회 / 관리자 화면. */
export function LoginGate({
  icon: Icon,
  title,
  description,
  placeholder,
  submitLabel,
  value,
  onValueChange,
  onSubmit,
  isLoading = false,
  footnote,
}: LoginGateProps) {
  return (
    <div className="flex min-h-[62vh] items-center justify-center py-6">
      <div className="w-full max-w-[23rem]">
        <div className="animate-rise rounded-3xl border border-line bg-surface p-6 shadow-lift sm:p-7">
          <div className="flex flex-col items-center text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
              <Icon className="h-[22px] w-[22px]" strokeWidth={2} />
            </span>
            <h1 className="mt-4 text-[19px] font-bold tracking-tight text-ink">{title}</h1>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{description}</p>
          </div>

          <form onSubmit={onSubmit} className="mt-6 space-y-3">
            <div className="relative">
              <Lock
                aria-hidden
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
              />
              <Input
                type="password"
                autoComplete="current-password"
                value={value}
                onChange={(event) => onValueChange(event.target.value)}
                placeholder={placeholder}
                aria-label="비밀번호"
                required
                className={cn("pl-10 text-center tracking-[0.3em] placeholder:tracking-normal")}
              />
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
              {isLoading ? "확인 중..." : submitLabel}
            </Button>
          </form>

          {footnote && (
            <p className="mt-4 border-t border-line-soft pt-4 text-center text-xs leading-relaxed text-faint">
              {footnote}
            </p>
          )}
        </div>
        <p className="mt-4 text-center text-xs text-faint">
          <Link
            href="/"
            className="rounded-md font-semibold text-muted underline-offset-4 transition hover:text-ink hover:underline focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
          >
            보고서 작성으로 돌아가기
          </Link>
        </p>
      </div>
    </div>
  );
}
