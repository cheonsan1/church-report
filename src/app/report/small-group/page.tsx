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
  HandHeart,
  LoaderCircle,
  Lock,
  NotebookPen,
  Send,
  UsersRound,
} from "lucide-react";
import { db } from "@/lib/firebase";
import {
  cn,
  extractMemberGroup,
  formatGroupLabel,
  getErrorCode,
  getErrorMessage,
  isSmallGroupTargetDept,
  isYoungAdultDept,
} from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { SectionCard } from "@/components/ui/SectionCard";
import { PageHeader } from "@/components/layout/PageHeader";

type AttendanceRecord = {
  memberId: string;
  status: "present" | "absent" | "";
  notes: string;
};

type MemberItem = {
  id: string;
  name: string;
  area: string;
};

export default function SmallGroupReport() {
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

  // 소그룹 특화 폼 상태
  const [ministryReport, setMinistryReport] = useState("");
  const [password, setPassword] = useState("");

  // 1. 교구 및 소그룹 대상 부서(청년부, 3040, 신혼부부 포함) 목록 불러오기
  useEffect(() => {
    async function fetchDepartments() {
      setIsLoadingDepts(true);
      setErrorMessage(null);
      try {
        const snapshot = await getDocs(collection(db, "departments"));
        if (!snapshot.empty) {
          const list = snapshot.docs
            .map((doc) => ({
              id: doc.id,
              name: doc.data().name || "",
              type: doc.data().type || "",
            }))
            .filter((dept) => isSmallGroupTargetDept(dept))
            .map(({ id, name }) => ({ id, name }));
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
          setErrorMessage("교구 및 부서 목록을 불러오는 중 오류가 발생했습니다: " + getErrorMessage(error));
        }
      } finally {
        setIsLoadingDepts(false);
      }
    }
    fetchDepartments();
  }, []);

  // 2. 교구/부서 선택 시 성도 전체를 1회만 조회하여 메모리에 캐싱 & 구역/소그룹 자동 추출
  useEffect(() => {
    async function fetchDeptMembers() {
      if (!selectedDept) return;
      setIsLoadingMembers(true);
      try {
        const selectedDeptObj = departments.find((d) => d.id === selectedDept);
        const selectedDeptName = selectedDeptObj?.name || "";
        const q = query(collection(db, "members"), where("department_id", "==", selectedDept));
        const snapshot = await getDocs(q);

        if (!snapshot.empty) {
          const fetched = snapshot.docs.map((doc) => {
            const data = doc.data();
            const groupName = extractMemberGroup(data);
            return {
              id: doc.id,
              name: (data.name || "").trim(),
              area: groupName === "알수없음" && selectedDeptName ? selectedDeptName : groupName,
            };
          });
          setAllDeptMembers(fetched);

          // 구역/소그룹 목록 자연정렬 추출 (예: 1구역, 2구역, 10구역, 효빈셀 등)
          const uniqueAreas = Array.from(
            new Set(fetched.map((doc) => doc.area || "알수없음").filter(Boolean))
          ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }));
          setAreas(uniqueAreas);
        } else {
          setAllDeptMembers([]);
          // 청년/3040/신혼부부 등 부서 단위로 아직 세부 구역 명단이 없을 경우 부서 자체를 선택 가능하도록 제공
          if (selectedDeptName && isYoungAdultDept(selectedDeptName)) {
            setAreas([selectedDeptName]);
          } else {
            setAreas([]);
          }
        }
      } catch (error: unknown) {
        console.error("fetchDeptMembers error:", error);
        alert("성도 명단을 불러오는 중 오류가 발생했습니다: " + getErrorMessage(error));
      } finally {
        setIsLoadingMembers(false);
      }
    }
    fetchDeptMembers();
  }, [selectedDept, departments]);

  // 3. 구역 선택 시 메모리에서 즉시 필터링 (네트워크 요청 제거 & 인덱스 에러 방지)
  const members = useMemo(() => {
    if (!selectedArea || allDeptMembers.length === 0) return [];
    return allDeptMembers
      .filter((m) => (m.area || "알수없음") === selectedArea)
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDept || !selectedArea) {
      alert("교구 및 부서와 구역 및 부서를 선택해주세요.");
      return;
    }

    setIsSubmitting(true);

    try {
      const deptName = departments.find((d) => d.id === selectedDept)?.name || "알 수 없음";

      const presentCount = Object.values(attendances).filter((att) => att.status === "present").length;

      // 1. small_group_reports 인서트
      const reportRef = await addDoc(collection(db, "small_group_reports"), {
        department_id: selectedDept,
        department_name: deptName,
        area: selectedArea,
        report_date: reportDate,
        author: author,
        meeting_attendees: presentCount,
        ministry_report: ministryReport,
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
        await Promise.all(
          attendanceInserts.map((att) => addDoc(collection(db, "small_group_attendance_records"), att))
        );
      }

      setIsSubmitting(false);
      alert("소그룹 보고서 제출이 완료되었습니다.");
      router.push("/");
    } catch (error: unknown) {
      alert("보고서 저장 중 오류가 발생했습니다: " + getErrorMessage(error));
      setIsSubmitting(false);
    }
  };

  const presentCount = members.filter((m) => attendances[m.id]?.status === "present").length;
  const absentCount = members.filter((m) => attendances[m.id]?.status === "absent").length;
  const pendingCount = members.length - presentCount - absentCount;
  const selectedDeptName = departments.find((d) => d.id === selectedDept)?.name || "";
  const showAttendanceStep = Boolean(selectedArea) && !isLoadingMembers;
  const reportStep = showAttendanceStep ? "03" : "02";
  const passwordStep = showAttendanceStep ? "04" : "03";

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        icon={HandHeart}
        tone="warn"
        title="소그룹 보고서"
        description="모임 출석과 심방 요청, 기도제목을 함께 나눕니다."
        backHref="/"
        backLabel="홈으로"
      />

      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
        {errorMessage && <Alert title="데이터베이스 접근 권한 오류">{errorMessage}</Alert>}

        <SectionCard
          icon={CalendarDays}
          step="01"
          title="기본 정보"
          description="모임 기준일과 부서·구역을 선택해 주세요."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="일시" required>
              <Input type="date" required value={reportDate} onChange={(e) => setReportDate(e.target.value)} />
            </Field>
            <Field label="작성자" required>
              <Input placeholder="이름 입력" required value={author} onChange={(e) => setAuthor(e.target.value)} />
            </Field>
            <Field label="교구 및 부서" required>
              <Select
                required
                value={selectedDept}
                onChange={handleDeptChange}
                disabled={isLoadingDepts}
                placeholder={isLoadingDepts ? "교구 및 부서를 불러오는 중..." : "교구 및 부서를 선택해주세요"}
                options={departments.map((d) => ({ label: d.name, value: d.id }))}
              />
            </Field>
            <Field label="구역 및 부서 선택" required hint="구역을 고르면 모임 명단이 나타납니다.">
              <Select
                required
                value={selectedArea}
                onChange={(e) => setSelectedArea(e.target.value)}
                disabled={!selectedDept || isLoadingMembers}
                placeholder={
                  isLoadingMembers
                    ? "목록 불러오는 중..."
                    : !selectedDept
                      ? "교구 및 부서를 먼저 선택해주세요"
                      : areas.length === 0
                        ? "등록된 구역 및 부서가 없습니다"
                        : "구역 및 부서를 선택해주세요"
                }
                options={areas.map((a) => {
                  const areaStr = String(a);
                  const formatted = formatGroupLabel(areaStr, selectedDeptName);
                  return {
                    label: formatted.endsWith("구역") && !areaStr.includes("구역") ? `${areaStr} 구역` : formatted,
                    value: areaStr,
                  };
                })}
              />
            </Field>
          </div>
        </SectionCard>

        {isLoadingMembers && (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-line bg-surface px-4 py-6 text-[13px] text-muted shadow-card">
            <LoaderCircle className="h-4 w-4 animate-spin text-brand-600" />
            성도 및 구역/부서 데이터를 불러오는 중입니다...
          </div>
        )}

        {selectedArea && !isLoadingMembers && (
          <SectionCard
            icon={UsersRound}
            step="02"
            title="성도 출결 및 유고사항"
            description="모임에 참석한 성도는 출석, 참석하지 못했다면 결석과 사유를 남겨 주세요."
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
          icon={NotebookPen}
          step={reportStep}
          title="보고 사항"
          description="모임 나눔과 심방 요청, 기도제목을 적어 주세요."
        >
          <Textarea
            className="min-h-[9.5rem]"
            placeholder="소그룹 모임 내용, 심방이 필요한 사항이나 기도제목 등을 자세히 적어주세요."
            value={ministryReport}
            onChange={(e) => setMinistryReport(e.target.value)}
          />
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
