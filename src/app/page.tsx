"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { collection, getDocs, orderBy, query, Timestamp, where } from "firebase/firestore";
import {
  ArrowRight,
  CalendarDays,
  ChevronRight,
  CircleCheck,
  Clock,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { REPORT_META, REPORT_TYPE_ORDER, type ReportType } from "@/lib/reportMeta";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn, formatKoreanToday, formatShortDateTime, formatDeptAndGroup } from "@/lib/utils";

type RecentSubmission = {
  id: string;
  name: string;
  type: ReportType;
  time: string;
};

const ROLE_CARDS: { type: ReportType; title: string; subtitle: string; description: string }[] = [
  {
    type: "sunday-school",
    title: "주일학교 보고서",
    subtitle: "부서별 주일 예배",
    description: "예배 담당자와 학생 출결, 주일헌금과 주간 사역을 기록합니다.",
  },
  {
    type: "parish",
    title: "교구 보고서",
    subtitle: "구역별 성도 출결",
    description: "구역 성도의 출결과 유고사항, 주중 심방 일정을 남깁니다.",
  },
  {
    type: "small-group",
    title: "소그룹 보고서",
    subtitle: "모임별 나눔과 기도",
    description: "모임 출석과 심방 요청, 기도제목을 함께 나눕니다.",
  },
];

const CARD_TONES: Record<ReportType, { chip: string; text: string; hover: string; glow: string }> = {
  "sunday-school": {
    chip: "bg-brand-50 text-brand-700 ring-brand-100",
    text: "text-brand-700",
    hover: "hover:border-brand-200",
    glow: "from-brand-400/25",
  },
  parish: {
    chip: "bg-sage-50 text-sage-600 ring-sage-100",
    text: "text-sage-700",
    hover: "hover:border-sage-100",
    glow: "from-sage-100",
  },
  "small-group": {
    chip: "bg-warn-50 text-warn-600 ring-warn-100",
    text: "text-warn-700",
    hover: "hover:border-warn-100",
    glow: "from-warn-100",
  },
};

export default function Home() {
  const [recentSubmissions, setRecentSubmissions] = useState<RecentSubmission[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchRecent() {
      try {
        const sixDaysAgo = new Date();
        sixDaysAgo.setDate(sixDaysAgo.getDate() - 6);
        const dateTimestamp = Timestamp.fromDate(sixDaysAgo);

        const ssRef = collection(db, "sunday_school_reports");
        const ssQuery = query(ssRef, where("created_at", ">=", dateTimestamp), orderBy("created_at", "desc"));
        const ssSnapshot = await getDocs(ssQuery);

        const parishRef = collection(db, "parish_reports");
        const parishQuery = query(
          parishRef,
          where("created_at", ">=", dateTimestamp),
          orderBy("created_at", "desc")
        );
        const parishSnapshot = await getDocs(parishQuery);

        const sgRef = collection(db, "small_group_reports");
        const sgQuery = query(sgRef, where("created_at", ">=", dateTimestamp), orderBy("created_at", "desc"));
        const sgSnapshot = await getDocs(sgQuery);

        const ssData: RecentSubmission[] = ssSnapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            name: data.department_name || "알 수 없음",
            type: "sunday-school",
            time: data.created_at?.toDate().toISOString() || new Date().toISOString(),
          };
        });

        const parishData: RecentSubmission[] = parishSnapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            name: `${data.department_name || "알 수 없음"} ${data.area || ""}구역`.trim(),
            type: "parish",
            time: data.created_at?.toDate().toISOString() || new Date().toISOString(),
          };
        });

        const sgData: RecentSubmission[] = sgSnapshot.docs.map((doc) => {
          const data = doc.data();
          return {
            id: doc.id,
            name: `${formatDeptAndGroup(data.department_name, data.area, " ")} (소그룹)`.trim(),
            type: "small-group",
            time: data.created_at?.toDate().toISOString() || new Date().toISOString(),
          };
        });

        const combined = [...ssData, ...parishData, ...sgData].sort(
          (a, b) => new Date(b.time).getTime() - new Date(a.time).getTime()
        );

        setRecentSubmissions(combined);
      } catch {
        setRecentSubmissions([]);
      } finally {
        setIsLoading(false);
      }
    }

    fetchRecent();
  }, []);

  const weeklyCounts = REPORT_TYPE_ORDER.map((type) => ({
    type,
    count: recentSubmissions.filter((submission) => submission.type === type).length,
  }));

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* 환영 배너 */}
      <section className="hero-surface animate-rise relative overflow-hidden rounded-[26px] px-5 py-7 text-white shadow-lift sm:px-9 sm:py-10">
        <div aria-hidden className="hero-grid-lines absolute inset-0" />
        <Image
          aria-hidden
          src="/symbol-cheonsan.png"
          alt=""
          width={154}
          height={222}
          className="pointer-events-none absolute -right-2 top-1/2 hidden h-40 w-auto -translate-y-1/2 object-contain opacity-[0.13] sm:block lg:right-8"
        />
        <div className="relative flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-2xs font-semibold tracking-[0.14em] text-white/85 ring-1 ring-inset ring-white/20">
              <Sparkles className="h-3.5 w-3.5 text-accent-300" strokeWidth={2.2} />
              천산중앙교회 사역보고
            </span>
            <h1 className="mt-4 text-[24px] font-bold leading-[1.32] tracking-tight sm:text-[33px]">
              이번 주 사역을
              <br className="sm:hidden" /> 정성껏 남겨 주세요
            </h1>
            <p className="mt-2.5 max-w-lg text-[13px] leading-relaxed text-white/70 sm:text-sm">
              주일학교·교구·소그룹 보고서를 한곳에서 작성하고, 제출 현황을 바로 확인할 수 있습니다.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <span
                suppressHydrationWarning
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-medium text-white/85 ring-1 ring-inset ring-white/15"
              >
                <CalendarDays className="h-3.5 w-3.5" strokeWidth={2.2} />
                {formatKoreanToday(new Date())}
              </span>
              <span className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-medium text-white/85 ring-1 ring-inset ring-white/15">
                {isLoading ? (
                  <>
                    <Clock className="h-3.5 w-3.5 animate-pulse" strokeWidth={2.2} />
                    제출 현황 확인 중
                  </>
                ) : (
                  <>
                    <CircleCheck className="h-3.5 w-3.5 text-emerald-300" strokeWidth={2.2} />
                    이번 주 {recentSubmissions.length}건 제출
                  </>
                )}
              </span>
            </div>
          </div>

          <div className="hidden w-[17rem] shrink-0 rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-sm lg:block">
            <div className="flex items-center justify-between">
              <p className="text-2xs font-semibold tracking-[0.14em] text-white/60">이번 주 제출</p>
              <span className="tabular rounded-full bg-white/15 px-2 py-0.5 text-2xs font-bold text-white">
                {isLoading ? "…" : `${recentSubmissions.length}건`}
              </span>
            </div>
            <ul className="mt-3 space-y-2">
              {weeklyCounts.map(({ type, count }) => {
                const meta = REPORT_META[type];
                const Icon = meta.icon;
                return (
                  <li key={type} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-[12.5px] font-medium text-white/80">
                      <Icon className="h-3.5 w-3.5 text-white/55" strokeWidth={2.2} />
                      {meta.label}
                    </span>
                    <span className="tabular text-[12.5px] font-semibold text-white">
                      {isLoading ? "–" : `${count}건`}
                    </span>
                  </li>
                );
              })}
            </ul>
            <Link
              href="/dashboard"
              className="mt-3.5 flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-[12px] font-semibold text-white/90 ring-1 ring-inset ring-white/15 transition hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white/50 focus-visible:ring-offset-2 focus-visible:ring-offset-brand-900"
            >
              전체 현황 보기
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 보고서 선택 */}
      <section aria-labelledby="write-heading">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <h2 id="write-heading" className="text-[17px] font-bold tracking-tight text-ink">
              보고서 작성
            </h2>
            <p className="mt-0.5 text-[13px] text-muted">맡은 사역에 맞는 보고서를 선택해 주세요.</p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3 sm:gap-4">
          {ROLE_CARDS.map((role) => {
            const meta = REPORT_META[role.type];
            const tone = CARD_TONES[role.type];
            const Icon = meta.icon;
            return (
              <Link
                key={role.type}
                href={meta.href}
                className={cn(
                  "group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface p-4 shadow-card outline-none transition duration-200 hover:-translate-y-0.5 hover:shadow-lift focus-visible:ring-2 focus-visible:ring-brand-500/40 focus-visible:ring-offset-2 sm:p-5",
                  tone.hover
                )}
              >
                <span
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute -right-10 -top-12 h-32 w-32 rounded-full bg-gradient-to-br to-transparent opacity-0 blur-2xl transition duration-300 group-hover:opacity-100",
                    tone.glow
                  )}
                />
                <div className="relative flex items-start justify-between gap-2">
                  <span
                    className={cn(
                      "flex h-11 w-11 items-center justify-center rounded-xl ring-1 ring-inset",
                      tone.chip
                    )}
                  >
                    <Icon className="h-5 w-5" strokeWidth={2} />
                  </span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full border border-line text-faint transition duration-200 group-hover:border-transparent group-hover:bg-brand-800 group-hover:text-white">
                    <ArrowRight className="h-4 w-4 transition group-hover:translate-x-px" />
                  </span>
                </div>
                <h3 className="relative mt-4 text-[16px] font-bold tracking-tight text-ink">{role.title}</h3>
                <p className={cn("relative mt-0.5 text-[12.5px] font-semibold", tone.text)}>{role.subtitle}</p>
                <p className="relative mt-2 text-[13px] leading-relaxed text-muted">{role.description}</p>
                <span className="relative mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold text-faint transition group-hover:text-ink">
                  작성하기
                  <ChevronRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 최근 제출 */}
      <section className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
        <header className="flex items-center justify-between gap-3 border-b border-line-soft px-4 py-3.5 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-success-50 text-success-600 ring-1 ring-inset ring-success-100">
              <CircleCheck className="h-[17px] w-[17px]" strokeWidth={2.1} />
            </span>
            <div>
              <h2 className="text-[15px] font-bold tracking-tight text-ink">최근 제출 완료</h2>
              <p className="text-2xs text-muted">최근 7일간 제출된 부서</p>
            </div>
          </div>
          {!isLoading && <Badge tone="brand">{recentSubmissions.length}건</Badge>}
        </header>

        <div className="p-2 sm:p-3">
          {isLoading ? (
            <div className="space-y-1.5" aria-label="불러오는 중">
              {[0, 1, 2].map((row) => (
                <div key={row} className="flex items-center gap-3 rounded-xl px-2.5 py-2.5">
                  <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-3.5 w-2/5" />
                    <Skeleton className="h-2.5 w-1/4" />
                  </div>
                  <Skeleton className="h-3 w-10" />
                </div>
              ))}
            </div>
          ) : recentSubmissions.length > 0 ? (
            <ul className="divide-y divide-line-soft/70">
              {recentSubmissions.map((sub) => {
                const meta = REPORT_META[sub.type];
                const tone = CARD_TONES[sub.type];
                const Icon = meta.icon;
                return (
                  <li key={`${sub.type}-${sub.id}`}>
                    <Link
                      href={`/report/edit?type=${sub.type}&id=${sub.id}`}
                      className="group flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-none"
                    >
                      <span
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
                          tone.chip
                        )}
                      >
                        <Icon className="h-4 w-4" strokeWidth={2.1} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 items-center gap-2">
                          <p className="truncate text-[13.5px] font-semibold text-ink">{sub.name}</p>
                          <Badge tone={meta.badge} className="shrink-0">
                            {meta.label}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-2xs text-faint">{formatShortDateTime(sub.time)}</p>
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-ink" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-line-strong/70 px-4 py-9 text-center">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-canvas text-faint">
                <TriangleAlert className="h-[18px] w-[18px]" strokeWidth={2} />
              </span>
              <p className="text-[13.5px] font-semibold text-ink-soft">아직 제출된 보고서가 없습니다</p>
              <p className="text-xs text-muted">이번 주 보고서를 작성하면 이곳에 표시됩니다.</p>
            </div>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 border-t border-line-soft px-4 py-3 sm:px-5">
          <p className="text-2xs leading-relaxed text-faint">
            제출한 보고서는 비밀번호로 확인·정리할 수 있습니다.
          </p>
          <Link
            href="/dashboard"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg text-[12.5px] font-semibold text-brand-700 outline-none transition hover:text-brand-900 focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
          >
            전체 현황
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </footer>
      </section>

      <p className="text-center text-2xs tracking-wide text-faint">
        {REPORT_TYPE_ORDER.map((type) => REPORT_META[type].label).join(" · ")} 사역보고서
      </p>
    </div>
  );
}
