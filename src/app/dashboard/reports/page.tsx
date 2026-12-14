"use client";

import { useMemo, useState } from "react";
import {
  Calendar,
  ChartColumn,
  Check,
  FileText,
  MessageSquare,
  Search,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { collection, doc, getDoc, getDocs, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { cn, formatDeptAndGroup } from "@/lib/utils";
import { REPORT_META, type ReportType } from "@/lib/reportMeta";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { LoginGate } from "@/components/layout/LoginGate";
import { PageHeader } from "@/components/layout/PageHeader";

type SundaySchoolReport = {
  id: string;
  report_date: string;
  author: string;
  preacher: string;
  presider: string;
  pray_er: string;
  praise_leader: string;
  attendance_student: number;
  attendance_teacher: number;
  attendance_newcomer: number;
  ministry_report: string;
  department_name: string;
  created_at: string;
  students: {
    name: string;
    isAttended: boolean;
    reason: string;
    grade: string;
    classGroup: string;
  }[];
  visitation_schedules: {
    day_of_week: string;
    target: string;
    description: string;
  }[];
};

type SmallGroupReport = {
  id: string;
  report_date: string;
  author: string;
  area: string;
  department_name: string;
  created_at: string;
  meeting_attendees: number;
  ministry_report: string;
  attendance_records: {
    status: string;
    notes: string;
    member_name: string;
  }[];
};

type ParishReport = {
  id: string;
  report_date: string;
  author: string;
  area: string;
  department_name: string;
  created_at: string;
  attendance_records: {
    status: string;
    notes: string;
    member_name: string;
  }[];
  visitation_schedules: {
    day_of_week: string;
    target: string;
    description: string;
  }[];
};

function DetailBlock({
  icon: Icon,
  title,
  children,
  className,
}: {
  icon: typeof Users;
  title: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("min-w-0", className)}>
      <h3 className="mb-2 flex items-center gap-1.5 text-[12.5px] font-bold tracking-tight text-ink-soft">
        <Icon className="h-4 w-4 text-brand-500" strokeWidth={2.1} />
        {title}
      </h3>
      {children}
    </section>
  );
}

function InfoRows({ rows }: { rows: { label: string; value: string | number; strong?: boolean }[] }) {
  return (
    <dl className="divide-y divide-line-soft rounded-xl border border-line-soft bg-canvas/40 px-3.5">
      {rows.map((row) => (
        <div
          key={row.label}
          className={cn(
            "flex items-center justify-between gap-3 py-2",
            row.strong && "font-bold text-ink"
          )}
        >
          <dt className={cn("text-[12.5px]", row.strong ? "text-ink" : "text-muted")}>{row.label}</dt>
          <dd className={cn("tabular text-[13px]", row.strong ? "text-ink" : "text-ink-soft")}>{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function AttendanceLine({ name, status, notes }: { name: string; status: string; notes?: string }) {
  const present = status === "present";
  return (
    <div className="flex items-start gap-2 py-2">
      <span
        className={cn(
          "mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full",
          present ? "bg-success-50 text-success-600" : "bg-red-50 text-red-500"
        )}
      >
        {present ? <Check className="h-3 w-3" strokeWidth={3} /> : <X className="h-3 w-3" strokeWidth={3} />}
      </span>
      <p className="min-w-0 text-[12.5px] leading-relaxed text-ink-soft">
        <span className="font-semibold text-ink">{name || "이름 없음"}</span>
        {notes ? <span className="ml-1 text-muted">({notes})</span> : null}
      </p>
    </div>
  );
}

function ScheduleRows({
  items,
}: {
  items: { day_of_week: string; target: string; description: string }[];
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line-strong/70 px-3.5 py-5 text-center text-xs text-muted">
        계획된 심방 일정이 없습니다.
      </div>
    );
  }
  return (
    <ul className="space-y-2">
      {items.map((schedule, idx) => (
        <li key={idx} className="flex items-start gap-2.5 rounded-xl border border-line-soft bg-canvas/40 p-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[11.5px] font-bold text-brand-700 ring-1 ring-inset ring-line">
            {schedule.day_of_week}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12.5px] font-semibold text-ink">{schedule.target}</p>
            {schedule.description && (
              <p className="mt-0.5 text-2xs leading-relaxed text-muted">{schedule.description}</p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function ReportCardHeader({
  type,
  title,
  date,
  author,
}: {
  type: ReportType;
  title: string;
  date: string;
  author: string;
}) {
  const meta = REPORT_META[type];
  const Icon = meta.icon;
  return (
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line-soft bg-canvas/40 px-4 py-3.5 sm:px-6">
      <div className="flex min-w-0 items-start gap-2.5">
        <span
          className={cn(
            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset",
            type === "sunday-school"
              ? "bg-brand-50 text-brand-700 ring-brand-100"
              : type === "parish"
                ? "bg-sage-50 text-sage-600 ring-sage-100"
                : "bg-warn-50 text-warn-600 ring-warn-100"
          )}
        >
          <Icon className="h-[17px] w-[17px]" strokeWidth={2.1} />
        </span>
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
            <h2 className="truncate text-[14.5px] font-bold tracking-tight text-ink">{title}</h2>
            <Badge tone={meta.badge}>{meta.label}</Badge>
          </div>
          <p className="mt-0.5 text-2xs text-faint">
            {date} · 작성 {author}
          </p>
        </div>
      </div>
    </header>
  );
}

export default function ReportsPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [isCheckingLogin, setIsCheckingLogin] = useState(false);

  const [activeTab, setActiveTab] = useState<ReportType>("sunday-school");
  const [searchText, setSearchText] = useState("");
  const [ssReports, setSsReports] = useState<SundaySchoolReport[]>([]);
  const [parishReports, setParishReports] = useState<ParishReport[]>([]);
  const [sgReports, setSgReports] = useState<SmallGroupReport[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  async function fetchData() {
    setIsLoading(true);

    try {
      // 주일학교
      const ssQuery = query(collection(db, "sunday_school_reports"), orderBy("created_at", "desc"));
      const ssSnapshot = await getDocs(ssQuery);
      if (!ssSnapshot.empty) {
        const ssData = await Promise.all(
          ssSnapshot.docs.map(async (docSnapshot) => {
            const d = docSnapshot.data();
            const reportId = docSnapshot.id;

            const schQuery = query(collection(db, "visitation_schedules"), where("report_id", "==", reportId));
            const schSnapshot = await getDocs(schQuery);
            const schedules = schSnapshot.docs.map((s) => s.data());

            return {
              id: reportId,
              ...d,
              created_at: d.created_at?.toDate().toISOString(),
              visitation_schedules: schedules,
            } as unknown as SundaySchoolReport;
          })
        );
        setSsReports(ssData);
      }

      // 소그룹
      const sgQuery = query(collection(db, "small_group_reports"), orderBy("created_at", "desc"));
      const sgSnapshot = await getDocs(sgQuery);
      if (!sgSnapshot.empty) {
        const sgData = await Promise.all(
          sgSnapshot.docs.map(async (docSnapshot) => {
            const d = docSnapshot.data();
            const reportId = docSnapshot.id;

            const attQuery = query(
              collection(db, "small_group_attendance_records"),
              where("report_id", "==", reportId)
            );
            const attSnapshot = await getDocs(attQuery);
            const attendances = attSnapshot.docs.map((a) => a.data());

            return {
              id: reportId,
              ...d,
              created_at: d.created_at?.toDate().toISOString(),
              attendance_records: attendances,
            } as unknown as SmallGroupReport;
          })
        );
        setSgReports(sgData);
      }

      // 교구
      const parishQuery = query(collection(db, "parish_reports"), orderBy("created_at", "desc"));
      const parishSnapshot = await getDocs(parishQuery);
      if (!parishSnapshot.empty) {
        const parishData = await Promise.all(
          parishSnapshot.docs.map(async (docSnapshot) => {
            const d = docSnapshot.data();
            const reportId = docSnapshot.id;

            // Fetch attendance
            const attQuery = query(collection(db, "attendance_records"), where("report_id", "==", reportId));
            const attSnapshot = await getDocs(attQuery);
            const attendances = attSnapshot.docs.map((a) => a.data());

            // Fetch schedules
            const schQuery = query(collection(db, "visitation_schedules"), where("report_id", "==", reportId));
            const schSnapshot = await getDocs(schQuery);
            const schedules = schSnapshot.docs.map((s) => s.data());

            return {
              id: reportId,
              ...d,
              created_at: d.created_at?.toDate().toISOString(),
              attendance_records: attendances,
              visitation_schedules: schedules,
            } as unknown as ParishReport;
          })
        );
        setParishReports(parishData);
      }
    } catch (error) {
      console.error("Failed to fetch reports", error);
    }

    setIsLoading(false);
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
      void fetchData();
    } else {
      alert("비밀번호가 틀렸습니다.");
    }
  };

  const keyword = searchText.trim().toLowerCase();
  const matches = (fields: (string | undefined)[]) =>
    keyword === "" || fields.some((field) => (field || "").toLowerCase().includes(keyword));

  const filteredSs = useMemo(
    () => ssReports.filter((report) => matches([report.department_name, report.author])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ssReports, keyword]
  );
  const filteredParish = useMemo(
    () => parishReports.filter((report) => matches([report.department_name, report.area, report.author])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [parishReports, keyword]
  );
  const filteredSg = useMemo(
    () => sgReports.filter((report) => matches([report.department_name, report.area, report.author])),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [sgReports, keyword]
  );

  if (!isAuthenticated) {
    return (
      <LoginGate
        icon={FileText}
        title="보고서 상세 조회"
        description="제출된 모든 사역 보고서의 세부 내역을 확인하려면 비밀번호를 입력해 주세요."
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

  const counts: Record<ReportType, number> = {
    "sunday-school": ssReports.length,
    parish: parishReports.length,
    "small-group": sgReports.length,
  };

  return (
    <div className="space-y-5">
      <PageHeader
        icon={ChartColumn}
        tone="brand"
        title="전체 보고서"
        description="지금까지 제출된 모든 사역 보고서의 세부 내역을 확인합니다."
        backHref="/dashboard"
        backLabel="대시보드로"
      />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="tablist"
          aria-label="보고서 종류"
          className="flex w-full items-center gap-0.5 rounded-xl border border-line bg-white p-1 shadow-xs sm:w-auto"
        >
          {(["sunday-school", "parish", "small-group"] as ReportType[]).map((type) => {
            const active = activeTab === type;
            return (
              <button
                key={type}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(type)}
                className={cn(
                  "flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg px-3 text-[12.5px] font-semibold transition sm:flex-none",
                  active ? "bg-brand-800 text-white shadow-sm" : "text-muted hover:bg-canvas hover:text-ink"
                )}
              >
                {REPORT_META[type].label}
                <span
                  className={cn(
                    "tabular rounded-full px-1.5 py-0.5 text-2xs",
                    active ? "bg-white/15 text-white" : "bg-canvas text-muted"
                  )}
                >
                  {counts[type]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full lg:w-64">
          <Search
            aria-hidden
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
          />
          <Input
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="부서 · 구역 · 작성자 검색"
            aria-label="보고서 검색"
            className="h-10 pl-9 text-[13px]"
          />
        </div>
      </div>

      {isLoading && (
        <div className="flex items-center justify-center rounded-2xl border border-line bg-surface px-4 py-12 text-[13px] text-muted shadow-card">
          데이터를 불러오는 중입니다...
        </div>
      )}

      {!isLoading && activeTab === "sunday-school" && (
        <div className="space-y-3 sm:space-y-4">
          {filteredSs.map((report) => (
            <Card key={report.id} className="overflow-hidden">
              <ReportCardHeader
                type="sunday-school"
                title={report.department_name}
                date={report.report_date}
                author={report.author}
              />
              <div className="grid gap-5 px-4 py-4 sm:px-6 sm:py-5 md:grid-cols-2">
                <div className="space-y-5">
                  <DetailBlock icon={UserRound} title="예배 담당자">
                    <InfoRows
                      rows={[
                        { label: "설교자", value: report.preacher || "-" },
                        { label: "사회자", value: report.presider || "-" },
                        { label: "기도자", value: report.pray_er || "-" },
                        { label: "찬양 인도", value: report.praise_leader || "-" },
                      ]}
                    />
                  </DetailBlock>

                  <DetailBlock icon={Users} title="출석 인원">
                    <InfoRows
                      rows={[
                        { label: "학생", value: `${report.attendance_student}명` },
                        { label: "교사", value: `${report.attendance_teacher}명` },
                        { label: "새가족", value: `${report.attendance_newcomer}명` },
                        {
                          label: "총계",
                          value: `${
                            report.attendance_student + report.attendance_teacher + report.attendance_newcomer
                          }명`,
                          strong: true,
                        },
                      ]}
                    />
                  </DetailBlock>

                  {report.students && report.students.length > 0 && (
                    <DetailBlock icon={Users} title={`학생 출결 내역 (${report.students.length}명)`}>
                      <div className="scroll-soft max-h-72 divide-y divide-line-soft overflow-y-auto rounded-xl border border-line-soft bg-canvas/40 px-3.5">
                        {[...report.students]
                          .sort((a, b) => {
                            const aGrade = a.grade || "";
                            const bGrade = b.grade || "";
                            if (aGrade !== bGrade) return aGrade.localeCompare(bGrade);

                            const aClass = a.classGroup || "";
                            const bClass = b.classGroup || "";
                            if (aClass !== bClass) return aClass.localeCompare(bClass);

                            return (a.name || "").localeCompare(b.name || "");
                          })
                          .map((student, idx) => (
                            <div key={idx} className="flex items-start gap-2 py-2">
                              <span
                                className={cn(
                                  "mt-0.5 h-2 w-2 shrink-0 rounded-full",
                                  student.isAttended ? "bg-brand-500" : "bg-red-400"
                                )}
                              />
                              <div className="min-w-0 text-[12.5px] leading-relaxed">
                                <span className="font-semibold text-ink">{student.name}</span>
                                <span className="ml-1.5 text-2xs text-faint">
                                  {student.grade}학년 {student.classGroup}반
                                </span>
                                {student.reason && <span className="ml-1 text-muted">({student.reason})</span>}
                              </div>
                            </div>
                          ))}
                      </div>
                    </DetailBlock>
                  )}
                </div>

                <div className="space-y-5">
                  <DetailBlock icon={FileText} title="주간 사역 보고">
                    <p className="min-h-[7rem] whitespace-pre-wrap rounded-xl border border-line-soft bg-canvas/40 p-3.5 text-[12.5px] leading-relaxed text-ink-soft">
                      {report.ministry_report || "내용 없음"}
                    </p>
                  </DetailBlock>

                  <DetailBlock icon={Calendar} title="주중 심방 일정">
                    <ScheduleRows items={report.visitation_schedules || []} />
                  </DetailBlock>
                </div>
              </div>
            </Card>
          ))}
          {filteredSs.length === 0 && (
            <p className="rounded-2xl border border-dashed border-line-strong/70 px-4 py-12 text-center text-[13px] text-muted">
              {keyword ? "검색 결과가 없습니다." : "제출된 주일학교 보고서가 없습니다."}
            </p>
          )}
        </div>
      )}

      {!isLoading && activeTab === "parish" && (
        <div className="space-y-3 sm:space-y-4">
          {filteredParish.map((report) => (
            <Card key={report.id} className="overflow-hidden">
              <ReportCardHeader
                type="parish"
                title={`${report.department_name} - ${report.area}구역`}
                date={report.report_date}
                author={report.author}
              />
              <div className="grid gap-5 px-4 py-4 sm:px-6 sm:py-5 md:grid-cols-2">
                <DetailBlock icon={Users} title={`성도 출결 내역 (${report.attendance_records?.length || 0}명)`}>
                  <div className="scroll-soft max-h-72 divide-y divide-line-soft overflow-y-auto rounded-xl border border-line-soft bg-canvas/40 px-3.5">
                    {report.attendance_records && report.attendance_records.length > 0 ? (
                      report.attendance_records.map((att, idx) => (
                        <AttendanceLine key={idx} name={att.member_name} status={att.status} notes={att.notes} />
                      ))
                    ) : (
                      <p className="py-4 text-center text-xs text-muted">기록된 출결이 없습니다.</p>
                    )}
                  </div>
                </DetailBlock>

                <DetailBlock icon={Calendar} title="주중 심방 일정">
                  <ScheduleRows items={report.visitation_schedules || []} />
                </DetailBlock>
              </div>
            </Card>
          ))}
          {filteredParish.length === 0 && (
            <p className="rounded-2xl border border-dashed border-line-strong/70 px-4 py-12 text-center text-[13px] text-muted">
              {keyword ? "검색 결과가 없습니다." : "제출된 교구 보고서가 없습니다."}
            </p>
          )}
        </div>
      )}

      {!isLoading && activeTab === "small-group" && (
        <div className="space-y-3 sm:space-y-4">
          {filteredSg.map((report) => (
            <Card key={report.id} className="overflow-hidden">
              <ReportCardHeader
                type="small-group"
                title={formatDeptAndGroup(report.department_name, report.area)}
                date={report.report_date}
                author={report.author}
              />
              <div className="grid gap-5 px-4 py-4 sm:px-6 sm:py-5 md:grid-cols-2">
                <div className="space-y-5">
                  <DetailBlock icon={Users} title="모임 인원">
                    <InfoRows rows={[{ label: "총 출석", value: `${report.meeting_attendees || 0}명`, strong: true }]} />
                  </DetailBlock>

                  <DetailBlock icon={UserRound} title={`성도 출결 내역 (${report.attendance_records?.length || 0}명)`}>
                    <div className="scroll-soft max-h-72 divide-y divide-line-soft overflow-y-auto rounded-xl border border-line-soft bg-canvas/40 px-3.5">
                      {report.attendance_records && report.attendance_records.length > 0 ? (
                        report.attendance_records.map((att, idx) => (
                          <AttendanceLine key={idx} name={att.member_name} status={att.status} notes={att.notes} />
                        ))
                      ) : (
                        <p className="py-4 text-center text-xs text-muted">기록된 출결이 없습니다.</p>
                      )}
                    </div>
                  </DetailBlock>
                </div>

                <DetailBlock icon={MessageSquare} title="보고 사항 (심방 요청 및 기도제목)">
                  <p className="min-h-[9rem] whitespace-pre-wrap rounded-xl border border-line-soft bg-canvas/40 p-3.5 text-[12.5px] leading-relaxed text-ink-soft">
                    {report.ministry_report || "내용 없음"}
                  </p>
                </DetailBlock>
              </div>
            </Card>
          ))}
          {filteredSg.length === 0 && (
            <p className="rounded-2xl border border-dashed border-line-strong/70 px-4 py-12 text-center text-[13px] text-muted">
              {keyword ? "검색 결과가 없습니다." : "제출된 소그룹 보고서가 없습니다."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
