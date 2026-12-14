"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  addDoc,
  collection,
  getDocs,
  query,
  Timestamp,
  where,
} from "firebase/firestore";
import {
  CalendarDays,
  Clock,
  LoaderCircle,
  Lock,
  Plus,
  Send,
  Trash2,
  Users,
  UsersRound,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { cn, getErrorCode, getErrorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Field } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { SectionCard } from "@/components/ui/SectionCard";
import { PageHeader } from "@/components/layout/PageHeader";

type AttendanceRecord = {
  memberId: string;
  status: "present" | "absent" | "";
  notes: string;
};

type Schedule = {
  dayOfWeek: string;
  target: string;
  description: string;
};

type MemberItem = {
  id: string;
  name: string;
  area: string;
};

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"].map((day) => ({ label: day, value: day }));

export default function ParishReport() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 데이터 상태
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [allDeptMembers, setAllDeptMembers] = useState<MemberItem[]>([]);
  const [areas, setAreas] = useState<string[]>([]);
  const [isLoadingDepts, setIsLoadingDepts] = useState(false);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 폼 상태
  const [reportDate, setReportDate] = useState("");
  const [author, setAuthor] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedArea, setSelectedArea] = useState("");
  const [attendances, setAttendances] = useState<Record<string, AttendanceRecord>>({});
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [password, setPassword] = useState("");

  // 1. 교구 목록 불러오기 (단일 쿼리 + 메모리 정렬로 복합 인덱스 의존성 제거)
  useEffect(() => {
    async function fetchDepartments() {
      setIsLoadingDepts(true);
      setErrorMessage(null);
      try {
        const q = query(collection(db, "departments"), where("type", "==", "parish"));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          const list = snapshot.docs.map((doc) => ({ id: doc.id, name: doc.data().name || "" }));
          list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
          setDepartments(list);
        } else {
          setDepartments([]);
        }
      } catch (error: unknown) {
        console.error("fetchDepartments error:", error);
        if (getErrorCode(error) === "permission-denied") {
          setErrorMessage(
            "Firebase Firestore 보안 규칙 만료로 접근이 차단되었습니다(permission-denied). Firebase 콘솔에서 규칙을 수정해주세요."
          );
        } else {
          setErrorMessage("교구 목록을 불러오는 중 오류가 발생했습니다: " + getErrorMessage(error));
        }
      } finally {
        setIsLoadingDepts(false);
      }
    }
    fetchDepartments();
  }, []);

  // 2. 교구 선택 시 성도 전체를 1회만 조회하여 메모리에 캐싱 & 구역 자동 추출
  useEffect(() => {
    async function fetchDeptMembers() {
      if (!selectedDept) return;
      setIsLoadingMembers(true);
      try {
        const q = query(collection(db, "members"), where("department_id", "==", selectedDept));
        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
          const fetched = snapshot.docs.map((doc) => ({
            id: doc.id,
            name: (doc.data().name || "").trim(),
            area: (doc.data().area || "").trim(),
          }));
          setAllDeptMembers(fetched);

          // 구역 목록 자연정렬 추출 (예: 1구역, 2구역, 10구역 순)
          const uniqueAreas = Array.from(new Set(fetched.map((m) => m.area).filter(Boolean))).sort((a, b) =>
            a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" })
          );
          setAreas(uniqueAreas);
        } else {
          setAllDeptMembers([]);
          setAreas([]);
        }
      } catch (error: unknown) {
        console.error("fetchDeptMembers error:", error);
        alert("성도 명단을 불러오는 중 오류가 발생했습니다: " + getErrorMessage(error));
      } finally {
        setIsLoadingMembers(false);
      }
    }
    fetchDeptMembers();
  }, [selectedDept]);

  // 3. 구역 선택 시 메모리에서 즉시 필터링 (네트워크 요청 제거 & 인덱스 에러 방지)
  const members = useMemo(() => {
    if (!selectedArea || allDeptMembers.length === 0) return [];
    return allDeptMembers
      .filter((m) => m.area === selectedArea)
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [selectedArea, allDeptMembers]);

  const handleDeptChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedDept(e.target.value);
    setSelectedArea("");
    setAllDeptMembers([]);
    setAreas([]);
    setAttendances({});
  };

  const updateAttendance = (memberId: string, field: keyof AttendanceRecord, value: string) => {
    setAttendances((prev) => {
      const current: AttendanceRecord = prev[memberId] ?? { memberId, status: "", notes: "" };
      const next: AttendanceRecord = { ...current };
      if (field === "status") {
        next.status = value as AttendanceRecord["status"];
      } else {
        next.notes = value;
      }
      return { ...prev, [memberId]: next };
    });
  };

  const addSchedule = () => {
    setSchedules((prev) => [...prev, { dayOfWeek: "월", target: "", description: "" }]);
  };

  const updateSchedule = (index: number, field: keyof Schedule, value: string) => {
    const newSchedules = [...schedules];
    newSchedules[index] = { ...newSchedules[index], [field]: value };
    setSchedules(newSchedules);
  };

  const removeSchedule = (index: number) => {
    setSchedules((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDept || !selectedArea) {
      alert("교구와 구역을 선택해주세요.");
      return;
    }

    setIsSubmitting(true);

    try {
      const deptName = departments.find((d) => d.id === selectedDept)?.name || "알 수 없음";

      // 1. parish_reports 인서트
      const reportRef = await addDoc(collection(db, "parish_reports"), {
        department_id: selectedDept,
        department_name: deptName,
        area: selectedArea,
        report_date: reportDate,
        author: author,
        password: password,
        created_at: Timestamp.now(),
      });
      const reportId = reportRef.id;

      // 2. 출결 기록 인서트
      const attendanceInserts = Object.values(attendances)
        .filter((att) => att.status !== "") // 상태가 기록된 것만
        .map((att) => ({
          report_id: reportId,
          member_id: att.memberId,
          member_name: members.find((m) => m.id === att.memberId)?.name || "",
          status: att.status,
          notes: att.notes,
        }));

      if (attendanceInserts.length > 0) {
        await Promise.all(attendanceInserts.map((att) => addDoc(collection(db, "attendance_records"), att)));
      }

      // 3. 심방 일정 인서트
      const scheduleInserts = schedules
        .filter((s) => s.target.trim() !== "")
        .map((s) => ({
          report_id: reportId,
          day_of_week: s.dayOfWeek,
          target: s.target,
          description: s.description,
          created_at: Timestamp.now(),
        }));

      if (scheduleInserts.length > 0) {
        await Promise.all(scheduleInserts.map((s) => addDoc(collection(db, "visitation_schedules"), s)));
      }

      setIsSubmitting(false);
      alert("교구 보고서 제출이 완료되었습니다.");
      router.push("/");
    } catch (error: unknown) {
      alert("보고서 저장 중 오류가 발생했습니다: " + getErrorMessage(error));
      setIsSubmitting(false);
    }
  };

  const presentCount = members.filter((m) => attendances[m.id]?.status === "present").length;
  const absentCount = members.filter((m) => attendances[m.id]?.status === "absent").length;
  const pendingCount = members.length - presentCount - absentCount;
  const showAttendanceStep = Boolean(selectedArea) && !isLoadingMembers;
  const scheduleStep = showAttendanceStep ? "03" : "02";
  const passwordStep = showAttendanceStep ? "04" : "03";

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        icon={Users}
        tone="sage"
        title="교구 보고서"
        description="구역 성도의 출결과 유고사항, 주중 심방 일정을 남깁니다."
        backHref="/"
        backLabel="홈으로"
      />

      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
        {errorMessage && <Alert title="데이터베이스 접근 권한 오류">{errorMessage}</Alert>}

        <SectionCard
          icon={CalendarDays}
          step="01"
          title="기본 정보"
          description="보고 기준일과 교구·구역을 선택해 주세요."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="일시" required>
              <Input type="date" required value={reportDate} onChange={(e) => setReportDate(e.target.value)} />
            </Field>
            <Field label="작성자" required>
              <Input placeholder="이름 입력" required value={author} onChange={(e) => setAuthor(e.target.value)} />
            </Field>
            <Field label="교구 선택" required>
              <Select
                required
                value={selectedDept}
                onChange={handleDeptChange}
                disabled={isLoadingDepts}
                placeholder={isLoadingDepts ? "교구를 불러오는 중..." : "교구를 선택해주세요"}
                options={departments.map((d) => ({ label: d.name, value: d.id }))}
              />
            </Field>
            <Field label="구역 선택" required hint="구역을 고르면 성도 명단이 나타납니다.">
              <Select
                required
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                disabled={!selectedDept || isLoadingMembers}
                placeholder={
                  isLoadingMembers
                    ? "구역 목록 불러오는 중..."
                    : !selectedDept
                      ? "교구를 먼저 선택해주세요"
                      : areas.length === 0
                        ? "등록된 구역이 없습니다"
                        : "구역을 선택해주세요"
                }
                options={areas.map((a) => {
                  const areaStr = String(a);
                  return { label: areaStr.includes("구역") ? areaStr : `${areaStr} 구역`, value: areaStr };
                })}
              />
            </Field>
          </div>
        </SectionCard>

        {isLoadingMembers && (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-4 py-6 text-[13px] text-muted shadow-card">
            <LoaderCircle className="h-4 w-4 animate-spin text-brand-600" />
            교구 성도 및 구역 데이터를 불러오는 중입니다...
          </div>
        )}

        {selectedArea && !isLoadingMembers && (
          <SectionCard
            icon={UsersRound}
            step="02"
            title="성도 출결 및 유고사항"
            description="출석 여부를 누르고, 결석한 경우 사유를 함께 적어 주세요."
          >
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-2xs font-semibold text-brand-700 ring-1 ring-inset ring-brand-100">
                출석 {presentCount}
              </span>
              <span className="rounded-full bg-red-50 px-2.5 py-1 text-2xs font-semibold text-red-700 ring-1 ring-inset ring-red-100">
                결석 {absentCount}
              </span>
              <span className="rounded-full bg-canvas px-2.5 py-1 text-2xs font-semibold text-muted ring-1 ring-inset ring-line">
                미확인 {pendingCount}
              </span>
            </div>

            {members.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line-strong/70 px-4 py-7 text-center text-[13px] text-muted">
                등록된 성도가 없습니다.
              </div>
            ) : (
              <div className="space-y-2">
                {members.map((member) => {
                  const record = attendances[member.id];
                  const isPresent = record?.status === "present";
                  const isAbsent = record?.status === "absent";
                  return (
                    <div
                      key={member.id}
                      className="flex flex-wrap items-center gap-2 rounded-xl border border-line-soft bg-canvas/40 p-2.5 sm:flex-nowrap sm:gap-3"
                    >
                      <div className="flex min-w-0 flex-1 items-center gap-2 sm:w-40 sm:flex-none">
                        <span
                          aria-hidden
                          className={cn(
                            "h-1.5 w-1.5 shrink-0 rounded-full",
                            isPresent ? "bg-brand-500" : isAbsent ? "bg-red-400" : "bg-line-strong"
                          )}
                        />
                        <span className="truncate text-[13.5px] font-semibold text-ink">{member.name}</span>
                      </div>

                      <div className="inline-flex shrink-0 rounded-xl border border-line bg-white p-0.5 shadow-xs">
                        <button
                          type="button"
                          aria-pressed={isPresent}
                          onClick={() => updateAttendance(member.id, "status", "present")}
                          className={cn(
                            "h-8 rounded-[0.55rem] px-3 text-[12.5px] font-semibold transition",
                            isPresent ? "bg-brand-800 text-white shadow-sm" : "text-muted hover:text-ink"
                          )}
                        >
                          출석
                        </button>
                        <button
                          type="button"
                          aria-pressed={isAbsent}
                          onClick={() => updateAttendance(member.id, "status", "absent")}
                          className={cn(
                            "h-8 rounded-[0.55rem] px-3 text-[12.5px] font-semibold transition",
                            isAbsent ? "bg-red-500 text-white shadow-sm" : "text-muted hover:text-ink"
                          )}
                        >
                          결석
                        </button>
                      </div>

                      <Input
                        aria-label={`${member.name} 유고사항`}
                        placeholder="유고사항 입력 (결석 사유 등)"
                        className="h-10 w-full text-[13px] sm:flex-1"
                        value={record?.notes || ""}
                        onChange={(e) => updateAttendance(member.id, "notes", e.target.value)}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </SectionCard>
        )}

        <SectionCard
          icon={Clock}
          step={scheduleStep}
          title="주중 심방 일정"
          description="이번 주에 심방할 대상과 내용을 적어 주세요."
          action={
            <Button type="button" variant="outline" size="sm" onClick={addSchedule}>
              <Plus className="h-4 w-4" />
              추가하기
            </Button>
          }
        >
          {schedules.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line-strong/70 px-4 py-6 text-center text-xs text-muted">
              등록된 심방 일정이 없습니다.
            </div>
          ) : (
            <div className="space-y-2">
              {schedules.map((schedule, index) => (
                <div key={index} className="rounded-xl border border-line-soft bg-canvas/40 p-2.5">
                  <div className="flex items-center gap-2">
                    <Select
                      className="w-20 shrink-0"
                      aria-label="요일"
                      value={schedule.dayOfWeek}
                      onChange={(e) => updateSchedule(index, "dayOfWeek", e.target.value)}
                      options={WEEKDAYS}
                    />
                    <Input
                      aria-label="심방 대상"
                      placeholder="대상 (예: 김성도 가정)"
                      className="h-10 flex-1"
                      value={schedule.target}
                      onChange={(e) => updateSchedule(index, "target", e.target.value)}
                      required
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label="일정 삭제"
                      className="shrink-0 text-faint hover:bg-red-50 hover:text-red-600"
                      onClick={() => removeSchedule(index)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                  <Input
                    aria-label="상세 내용"
                    placeholder="상세 내용"
                    className="mt-2 h-10 text-[13px]"
                    value={schedule.description}
                    onChange={(e) => updateSchedule(index, "description", e.target.value)}
                  />
                </div>
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          icon={Lock}
          step={passwordStep}
          title="비밀번호"
          description="제출한 보고서를 나중에 확인·정리할 때 쓰는 비밀번호입니다."
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
            <Field label="수정·삭제용 비밀번호" required className="sm:w-56">
              <Input
                type="password"
                placeholder="비밀번호 입력"
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <p className="text-xs leading-relaxed text-faint sm:mt-7 sm:flex-1">
              숫자 4자리처럼 기억하기 쉬운 값으로 정해 주세요. 잊어버리면 보고서를 정리할 수 없습니다.
            </p>
          </div>
        </SectionCard>

        <div className="sticky bottom-3 z-20 pt-1 sm:bottom-5">
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-white/90 p-2.5 shadow-bar backdrop-blur-md sm:p-3">
            <p className="hidden flex-1 text-xs leading-relaxed text-muted sm:block">
              작성한 내용은 제출 후에도 비밀번호로 관리할 수 있습니다.
            </p>
            <Button type="submit" size="lg" className="w-full sm:w-auto sm:min-w-[10rem]" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  제출 중...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  제출하기
                </>
              )}
            </Button>
          </div>
        </div>
      </form>
    </div>
  );
}
