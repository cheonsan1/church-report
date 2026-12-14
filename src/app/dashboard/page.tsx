"use client";

import { useState } from "react";
import type { LucideIcon } from "lucide-react";
import {
  ArrowRight,
  CalendarCheck,
  ChartColumn,
  GraduationCap,
  HandHeart,
  LayoutDashboard,
  Sparkles,
  UserRound,
  Users,
  UsersRound,
} from "lucide-react";
import { collection, doc, getDoc, getDocs, limit, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { cn, formatDeptAndGroup } from "@/lib/utils";
import { REPORT_META, type ReportType } from "@/lib/reportMeta";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { LoginGate } from "@/components/layout/LoginGate";
import { PageHeader } from "@/components/layout/PageHeader";

type SundaySchoolReport = {
  id: string;
  report_date: string;
  author: string;
  attendance_student: number;
  attendance_teacher: number;
  attendance_newcomer: number;
  ministry_report: string;
  department_name: string;
};

type ParishReport = {
  id: string;
  report_date: string;
  author: string;
  area: string;
  department_name: string;
};

type SmallGroupReport = {
  id: string;
  report_date: string;
  author: string;
  area: string;
  department_name: string;
  meeting_count?: number;
  meeting_attendees?: number;
  ministry_report: string;
};

type Schedule = {
  id: string;
  day_of_week: string;
  target: string;
  description: string;
  type?: string;
  department_name?: string;
};

function StatCard({
  label,
  value,
  unit = "명",
  hint,
  icon: Icon,
}: {
  label: string;
  value: number | string;
  unit?: string;
  hint: string;
  icon: LucideIcon;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:border-line-strong sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-[12.5px] font-semibold text-muted">{label}</p>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-canvas text-brand-700 ring-1 ring-inset ring-line">
          <Icon className="h-4 w-4" strokeWidth={2.1} />
        </span>
      </div>
      <p className="tabular mt-2.5 text-[24px] font-bold leading-none tracking-tight text-ink sm:text-[26px]">
        {value}
        <span className="ml-0.5 text-[12px] font-semibold text-muted">{unit}</span>
      </p>
      <p className="mt-1.5 truncate text-2xs text-faint">{hint}</p>
    </div>
  );
}

function ScheduleList({
  items,
  emptyText,
  tone = "brand",
}: {
  items: Schedule[];
  emptyText: string;
  tone?: "brand" | "sage";
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line-strong/70 px-4 py-7 text-center text-xs text-muted">
        {emptyText}
      </div>
    );
  }

  return (
    <ul className="space-y-2">
      {items.map((schedule) => (
        <li
          key={schedule.id}
          className="flex items-start gap-3 rounded-xl border border-line-soft bg-canvas/40 p-2.5"
        >
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[12px] font-bold ring-1 ring-inset",
              tone === "brand"
                ? "bg-white text-brand-700 ring-brand-100"
                : "bg-white text-sage-700 ring-sage-100"
            )}
          >
            {schedule.day_of_week}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
              <p className="truncate text-[13px] font-semibold text-ink">{schedule.target}</p>
              {schedule.department_name && <Badge tone="neutral">{schedule.department_name}</Badge>}
            </div>
            <p className="mt-0.5 truncate text-2xs text-muted">{schedule.description || "상세 내용 없음"}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ReportRow({
  type,
  title,
  meta,
  detail,
  body,
}: {
  type: ReportType;
  title: string;
  meta: string;
  detail?: string;
  body?: string;
}) {
  const metaInfo = REPORT_META[type];
  const Icon = metaInfo.icon;
  return (
    <article className="rounded-xl border border-line-soft bg-white p-3 transition hover:border-line-strong">
      <div className="flex items-start gap-2.5">
        <span
          className={cn(
            "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-inset",
            type === "sunday-school"
              ? "bg-brand-50 text-brand-700 ring-brand-100"
              : type === "parish"
                ? "bg-sage-50 text-sage-600 ring-sage-100"
                : "bg-warn-50 text-warn-600 ring-warn-100"
          )}
        >
          <Icon className="h-4 w-4" strokeWidth={2.1} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="truncate text-[13.5px] font-semibold text-ink">{title}</h3>
            <Badge tone={metaInfo.badge}>{metaInfo.label}</Badge>
          </div>
          <p className="mt-0.5 text-2xs text-faint">{meta}</p>
          {detail && <p className="mt-1 text-[12.5px] text-ink-soft">{detail}</p>}
          {body && (
            <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap rounded-lg bg-canvas/60 px-2.5 py-2 text-[12px] leading-relaxed text-muted">
              {body}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

export default function DashboardPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [isCheckingLogin, setIsCheckingLogin] = useState(false);

  const [ssReports, setSsReports] = useState<SundaySchoolReport[]>([]);
  const [parishReports, setParishReports] = useState<ParishReport[]>([]);
  const [sgReports, setSgReports] = useState<SmallGroupReport[]>([]);
  const [parishSchedules, setParishSchedules] = useState<Schedule[]>([]);
  const [ssSchedules, setSsSchedules] = useState<Schedule[]>([]);

  // Stats
  const [totalSsAttendance, setTotalSsAttendance] = useState(0);
  const [totalNewcomers, setTotalNewcomers] = useState(0);
  const [totalParishAttendance, setTotalParishAttendance] = useState(0);
  const [totalSgAttendance, setTotalSgAttendance] = useState(0);

  async function fetchDashboardData() {
    try {
      // 1. 주일학교 보고서
      const ssQuery = query(collection(db, "sunday_school_reports"), orderBy("created_at", "desc"));
      const ssSnapshot = await getDocs(ssQuery);

      const ssData = ssSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as SundaySchoolReport);
      setSsReports(ssData);

      const attSum = ssData.reduce(
        (acc, curr) => acc + (curr.attendance_student || 0) + (curr.attendance_teacher || 0),
        0
      );
      const newSum = ssData.reduce((acc, curr) => acc + (curr.attendance_newcomer || 0), 0);
      setTotalSsAttendance(attSum);
      setTotalNewcomers(newSum);

      // 2. 교구 보고서
      const parishQuery = query(collection(db, "parish_reports"), orderBy("created_at", "desc"));
      const parishSnapshot = await getDocs(parishQuery);

      const parishData = parishSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as ParishReport);
      setParishReports(parishData);

      // 2.5 소그룹 보고서
      const sgQuery = query(collection(db, "small_group_reports"), orderBy("created_at", "desc"));
      const sgSnapshot = await getDocs(sgQuery);

      const sgData = sgSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as SmallGroupReport);
      setSgReports(sgData);

      // 3. 교구 출석 (총합계산용)
      const attQuery = query(collection(db, "attendance_records"), where("status", "==", "present"));
      const attSnapshot = await getDocs(attQuery);
      setTotalParishAttendance(attSnapshot.size);

      // 3.5 소그룹 출석
      const sgAttQuery = query(
        collection(db, "small_group_attendance_records"),
        where("status", "==", "present")
      );
      const sgAttSnapshot = await getDocs(sgAttQuery);
      setTotalSgAttendance(sgAttSnapshot.size);

      // 4. 심방 일정 (최근 20건을 가져와 분류)
      const scheduleQuery = query(
        collection(db, "visitation_schedules"),
        orderBy("created_at", "desc"),
        limit(20)
      );
      const scheduleSnapshot = await getDocs(scheduleQuery);

      const allSchedules = scheduleSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Schedule);
      setParishSchedules(allSchedules.filter((s) => s.type !== "sunday_school"));
      setSsSchedules(allSchedules.filter((s) => s.type === "sunday_school"));
    } catch (error) {
      console.error("Dashboard fetch error:", error);
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCheckingLogin(true);
    let realViewerPass = "1234";

    try {
      const passDoc = await getDoc(doc(db, "settings", "passwords"));
      if (passDoc.exists() && passDoc.data().viewer) {
        realViewerPass = passDoc.data().viewer;
      }
    } catch (error) {
      console.error("Error fetching password:", error);
    }

    setIsCheckingLogin(false);
    if (password === realViewerPass) {
      setIsAuthenticated(true);
      void fetchDashboardData();
    } else {
      alert("비밀번호가 틀렸습니다.");
    }
  };

  if (!isAuthenticated) {
    return (
      <LoginGate
        icon={LayoutDashboard}
        title="주간 대시보드"
        description="제출된 사역 보고 현황을 확인하려면 조회 전용 비밀번호를 입력해 주세요."
        placeholder="조회 전용 비밀번호"
        submitLabel="접속하기"
        value={password}
        onValueChange={setPassword}
        onSubmit={handleLogin}
        isLoading={isCheckingLogin}
        footnote="비밀번호는 관리자 설정에서 변경할 수 있습니다."
      />
    );
  }

  const totalAttendance = totalSsAttendance + totalParishAttendance + totalSgAttendance;
  const totalReports = ssReports.length + parishReports.length + sgReports.length;

  return (
    <div className="space-y-5 sm:space-y-7">
      <PageHeader
        icon={ChartColumn}
        title="주간 대시보드"
        description="이번 주 제출된 사역 보고 현황과 통계입니다."
        actions={
          <Button
            variant="outline"
            size="sm"
            className="w-full sm:w-auto"
            onClick={() => (window.location.href = "/dashboard/reports")}
          >
            전체 보고서 보기
            <ArrowRight className="h-4 w-4" />
          </Button>
        }
      />

      <section aria-label="요약 지표" className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="총 출석"
          value={totalAttendance}
          hint="모든 사역 누적"
          icon={UsersRound}
        />
        <StatCard label="주일학교" value={totalSsAttendance} hint={`보고서 ${ssReports.length}건`} icon={GraduationCap} />
        <StatCard label="교구 출석" value={totalParishAttendance} hint={`보고서 ${parishReports.length}건`} icon={Users} />
        <StatCard label="소그룹 모임" value={totalSgAttendance} hint={`보고서 ${sgReports.length}건`} icon={HandHeart} />
        <StatCard label="새가족" value={totalNewcomers} hint="주일학교 기준" icon={Sparkles} />
        <StatCard
          label="심방 예정"
          value={parishSchedules.length + ssSchedules.length}
          unit="건"
          hint={`교구 ${parishSchedules.length} · 주일학교 ${ssSchedules.length}`}
          icon={CalendarCheck}
        />
      </section>

      <div className="grid gap-4 lg:grid-cols-3 lg:gap-5">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-3 pb-3">
            <div className="min-w-0">
              <CardTitle>최근 제출된 보고서</CardTitle>
              <CardDescription className="mt-1">부서별로 제출된 사역 보고 {totalReports}건</CardDescription>
            </div>
            <Badge tone="brand">{totalReports}건</Badge>
          </CardHeader>
          <CardContent>
            <div className="scroll-soft max-h-[30rem] space-y-2 overflow-y-auto pr-1 [mask-image:linear-gradient(to_bottom,#000_92%,transparent)]">
              {ssReports.map((report) => (
                <ReportRow
                  key={`ss-${report.id}`}
                  type="sunday-school"
                  title={report.department_name}
                  meta={`${report.report_date} · 작성 ${report.author}`}
                  detail={`학생 ${report.attendance_student}명 · 교사 ${report.attendance_teacher}명 · 새가족 ${report.attendance_newcomer}명`}
                  body={report.ministry_report}
                />
              ))}

              {parishReports.map((report) => (
                <ReportRow
                  key={`parish-${report.id}`}
                  type="parish"
                  title={`${report.department_name} - ${report.area}구역`}
                  meta={`${report.report_date} · 작성 ${report.author}`}
                  body="상세 출결 및 심방 일정은 전체 보고서에서 확인할 수 있습니다."
                />
              ))}

              {sgReports.map((report) => (
                <ReportRow
                  key={`sg-${report.id}`}
                  type="small-group"
                  title={`${formatDeptAndGroup(report.department_name, report.area)} (소그룹)`}
                  meta={`${report.report_date} · 작성 ${report.author}`}
                  detail={`모임 인원 ${report.meeting_attendees ?? report.meeting_count ?? 0}명`}
                  body={report.ministry_report}
                />
              ))}

              {totalReports === 0 && (
                <div className="flex flex-col items-center gap-1.5 rounded-xl border border-dashed border-line-strong/70 px-4 py-10 text-center">
                  <UserRound className="h-5 w-5 text-faint" />
                  <p className="text-[13.5px] font-semibold text-ink-soft">아직 제출된 보고서가 없습니다</p>
                  <p className="text-xs text-muted">보고서가 제출되면 이곳에 표시됩니다.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:space-y-5">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-[15px]">교구 심방 스케줄</CardTitle>
              <CardDescription className="mt-1">최근 등록된 교구 심방 일정</CardDescription>
            </CardHeader>
            <CardContent>
              <ScheduleList items={parishSchedules} emptyText="등록된 심방 일정이 없습니다." tone="sage" />
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-[15px]">주일학교 심방 스케줄</CardTitle>
              <CardDescription className="mt-1">최근 등록된 주일학교 심방 일정</CardDescription>
            </CardHeader>
            <CardContent>
              <ScheduleList items={ssSchedules} emptyText="등록된 심방 일정이 없습니다." tone="brand" />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
