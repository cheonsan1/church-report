"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, LayoutDashboard, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { href: "/", label: "홈", icon: House, match: (pathname: string) => pathname === "/" || pathname.startsWith("/report") },
  { href: "/dashboard", label: "대시보드", icon: LayoutDashboard, match: (pathname: string) => pathname.startsWith("/dashboard") },
  { href: "/admin", label: "관리자", icon: Settings, match: (pathname: string) => pathname.startsWith("/admin") },
];

export function Header() {
  const pathname = usePathname() ?? "/";

  return (
    <header className="sticky top-0 z-50 w-full border-b border-line/80 bg-white/85 backdrop-blur-xl supports-[backdrop-filter]:bg-white/70">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-2 px-4 sm:h-[4.5rem] sm:gap-4 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="group flex min-w-0 items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
          aria-label="천산중앙교회 사역보고서 홈"
        >
          <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs ring-1 ring-line transition group-hover:ring-brand-200">
            <Image
              src="/symbol-cheonsan.png"
              alt="천산중앙교회 심볼"
              width={154}
              height={222}
              priority
              className="h-6 w-auto object-contain"
            />
          </span>
          <span className="min-w-0 leading-none">
            <span className="block truncate text-[15px] font-bold tracking-tight text-ink">천산중앙교회</span>
            <span className="mt-1 block truncate text-[10.5px] font-semibold tracking-[0.18em] text-faint">
              사역보고서
            </span>
          </span>
        </Link>

        <div className="flex-1" />

        {/* Desktop / tablet nav — pill segmented control */}
        <nav
          aria-label="주요 메뉴"
          className="hidden items-center gap-1 rounded-full border border-line bg-white/70 p-1 shadow-xs sm:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-semibold transition outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 lg:px-4",
                  active
                    ? "bg-brand-800 text-white shadow-sm"
                    : "text-muted hover:bg-canvas hover:text-ink"
                )}
              >
                <Icon className="h-4 w-4" strokeWidth={2.1} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Mobile nav — icon only, keeps 390px free of wrapping */}
        <nav
          aria-label="주요 메뉴"
          className="flex items-center gap-0.5 rounded-full border border-line bg-white/70 p-1 shadow-xs sm:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-label={item.label}
                title={item.label}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full transition outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2",
                  active ? "bg-brand-800 text-white shadow-sm" : "text-muted active:bg-canvas"
                )}
              >
                <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="h-px w-full bg-gradient-to-r from-transparent via-accent-500/15 to-transparent" />
    </header>
  );
}
