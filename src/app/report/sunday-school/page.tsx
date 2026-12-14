"use client";

import { useEffect, useState } from "react";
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
  Check,
  Clock,
  GraduationCap,
  LoaderCircle,
  Lock,
  NotebookPen,
  Plus,
  Send,
  Trash2,
  UserRound,
  UsersRound,
  Wallet,
} from "lucide-react";
import { db } from "@/lib/firebase";
import { getErrorCode, getErrorMessage } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Field } from "@/components/ui/Field";
import { Alert } from "@/components/ui/Alert";
import { SectionCard } from "@/components/ui/SectionCard";
import { PageHeader } from "@/components/layout/PageHeader";

type Schedule = {
  dayOfWeek: string;
  target: string;
  description: string;
};

type Student = {
  id: string;
  grade: string;
  classGroup: string;
  name: string;
  isAttended: boolean;
  reason: string;
};

const WEEKDAYS = ["월", "화", "수", "목", "금", "토", "주일"].map((day) => ({ label: day, value: day }));

export default function SundaySchoolReport() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [departments, setDepartments] = useState<{ id: string; name: string }[]>([]);
  const [isLoadingDepts, setIsLoadingDepts] = useState(false);
  const [isLoadingStudents, setIsLoadingStudents] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // 폼 상태
  const [reportDate, setReportDate] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [author, setAuthor] = useState("");
  const [preacher, setPreacher] = useState("");
  const [presider, setPresider] = useState("");
  const [prayer, setPrayer] = useState("");
  const [praiseLeader, setPraiseLeader] = useState("");
  const [attStudent, setAttStudent] = useState("0");
  const [attTeacher, setAttTeacher] = useState("0");
  const [attNewcomer, setAttNewcomer] = useState("0");
  const [offering, setOffering] = useState("");
  const [ministryReport, setMinistryReport] = useState("");
  const [password, setPassword] = useState("");

  const [students, setStudents] = useState<Student[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);

  useEffect(() => {
    async function fetchDepartments() {
      setIsLoadingDepts(true);
      setErrorMessage(null);
      try {
        const q = query(collection(db, "departments"), where("type", "==", "sunday_school"));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          const list = snapshot.docs.map((doc) => ({ id: doc.id, name: doc.data().name || "" }));
          list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
          setDepartments(list);
        } else {
          setDepartments([]);
        }
      } catch (error: unknown) {
        console.error("Failed to fetch departments", error);
        if (getErrorCode(error) === "permission-denied") {
          setErrorMessage(
            "Firebase Firestore 보안 규칙 만료로 접근이 차단되었습니다(permission-denied). Firebase 콘솔에서 규칙을 수정해주세요."
          );
        } else {
          setErrorMessage("부서 목록을 불러오는 중 오류가 발생했습니다: " + getErrorMessage(error));
        }
      } finally {
        setIsLoadingDepts(false);
      }
    }
    fetchDepartments();
  }, []);

  useEffect(() => {
    async function fetchStudents() {
      if (!selectedDept) {
        setStudents([]);
        return;
      }
      setIsLoadingStudents(true);
      try {
        const q = query(collection(db, "members"), where("department_id", "==", selectedDept));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          const fetchedStudents: Student[] = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
              id: doc.id,
              grade: data.grade || "",
              classGroup: data.classGroup || "",
              name: data.name || "",
              isAttended: true,
              reason: "",
            };
          });
          // 클라이언트 측 정렬 (복합 인덱스 오류 방지)
          fetchedStudents.sort((a, b) => {
            const aGrade = a.grade || "";
            const bGrade = b.grade || "";
            if (aGrade !== bGrade) return aGrade.localeCompare(bGrade);

            const aClass = a.classGroup || "";
            const bClass = b.classGroup || "";
            if (aClass !== bClass) return aClass.localeCompare(bClass);

            return a.name.localeCompare(b.name);
          });
          setStudents(fetchedStudents);
        } else {
          setStudents([]);
        }
      } catch (error) {
        console.error("Failed to fetch students", error);
      } finally {
        setIsLoadingStudents(false);
      }
    }
    fetchStudents();
  }, [selectedDept]);

  const handleAddStudent = () => {
    setStudents([
      ...students,
      { id: Date.now().toString(), grade: "", classGroup: "", name: "", isAttended: true, reason: "" },
    ]);
  };

  const handleUpdateStudent = (id: string, field: keyof Student, value: string | boolean) => {
    setStudents(students.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const handleRemoveStudent = (id: string) => {
    setStudents(students.filter((s) => s.id !== id));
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
    setIsSubmitting(true);
    try {
      const deptName = departments.find((d) => d.id === selectedDept)?.name || "알 수 없음";

      const reportRef = await addDoc(collection(db, "sunday_school_reports"), {
        department_id: selectedDept,
        department_name: deptName,
        report_date: reportDate,
        author: author,
        preacher: preacher,
        presider: presider,
        pray_er: prayer,
        praise_leader: praiseLeader,
        attendance_student: parseInt(attStudent) || 0,
        attendance_teacher: parseInt(attTeacher) || 0,
        attendance_newcomer: parseInt(attNewcomer) || 0,
        offering: parseInt(offering) || 0,
        students: students,
        ministry_report: ministryReport,
        password: password,
        created_at: Timestamp.now(),
      });
      const reportId = reportRef.id;

      const scheduleInserts = schedules
        .filter((s) => s.target.trim() !== "")
        .map((s) => ({
          report_id: reportId,
          department_id: selectedDept,
          department_name: deptName,
          type: "sunday_school",
          day_of_week: s.dayOfWeek,
          target: s.target,
          description: s.description,
          created_at: Timestamp.now(),
        }));

      if (scheduleInserts.length > 0) {
        await Promise.all(scheduleInserts.map((s) => addDoc(collection(db, "visitation_schedules"), s)));
      }

      setIsSubmitting(false);
      alert("주일학교 보고서 제출이 완료되었습니다.");
      router.push("/");
    } catch (error: unknown) {
      setIsSubmitting(false);
      alert("오류가 발생했습니다: " + getErrorMessage(error));
    }
  };

  const totalAttendance = (parseInt(attStudent) || 0) + (parseInt(attTeacher) || 0) + (parseInt(attNewcomer) || 0);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        icon={GraduationCap}
        tone="brand"
        title="주일학교 보고서"
        description="부서별 주일 예배와 학생 출결, 주간 사역을 기록합니다."
        backHref="/"
        backLabel="홈으로"
      />

      <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
        {errorMessage && (
          <Alert title="데이터베이스 접근 권한 오류">{errorMessage}</Alert>
        )}

        <SectionCard
          icon={CalendarDays}
          step="01"
          title="기본 정보"
          description="예배가 있었던 주일 날짜와 부서를 선택해 주세요."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="일시 (주일)" required>
              <Input type="date" required value={reportDate} onChange={(e) => setReportDate(e.target.value)} />
            </Field>
            <Field label="부서 선택" required hint="부서를 고르면 학생 명단이 자동으로 불러와집니다.">
              <Select
                required
                value={selectedDept}
                onChange={(e) => setSelectedDept(e.target.value)}
                disabled={isLoadingDepts}
                placeholder={isLoadingDepts ? "부서를 불러오는 중..." : "부서를 선택해주세요"}
                options={departments.map((d) => ({ label: d.name, value: d.id }))}
              />
            </Field>
          </div>
        </SectionCard>

        <SectionCard
          icon={UserRound}
          step="02"
          title="예배 담당자"
          description="예배를 섬기신 분들을 적어 주세요."
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="작성자" required>
              <Input placeholder="이름 입력" required value={author} onChange={(e) => setAuthor(e.target.value)} />
            </Field>
            <Field label="설교자" required>
              <Input placeholder="이름 입력" required value={preacher} onChange={(e) => setPreacher(e.target.value)} />
            </Field>
            <Field label="사회자">
              <Input placeholder="이름 입력" value={presider} onChange={(e) => setPresider(e.target.value)} />
            </Field>
            <Field label="기도자">
              <Input placeholder="이름 입력" value={prayer} onChange={(e) => setPrayer(e.target.value)} />
            </Field>
            <Field label="찬양 인도자">
              <Input placeholder="이름 입력" value={praiseLeader} onChange={(e) => setPraiseLeader(e.target.value)} />
            </Field>
          </div>
        </SectionCard>

        <SectionCard
          icon={UsersRound}
          step="03"
          title="학생 출결"
          description="출석한 학생은 체크하고, 결석했다면 사유를 남겨 주세요."
          action={
            <Button type="button" size="sm" variant="outline" onClick={handleAddStudent}>
              <Plus className="h-4 w-4" />
              명단 추가
            </Button>
          }
        >
          {isLoadingStudents ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-line-soft bg-canvas/60 px-4 py-6 text-[13px] text-muted">
              <LoaderCircle className="h-4 w-4 animate-spin text-brand-600" />
              학생 명단을 불러오는 중입니다...
            </div>
          ) : (
            <div className="space-y-2">
              <div className="mb-1.5 hidden items-center gap-2 px-2.5 md:flex">
                <span className="w-6 shrink-0" />
                <span className="w-[4.5rem] shrink-0 text-2xs font-semibold text-faint">학년</span>
                <span className="w-[4.5rem] shrink-0 text-2xs font-semibold text-faint">반</span>
                <span className="min-w-0 flex-1 text-2xs font-semibold text-faint">이름</span>
                <span className="w-[5.75rem] shrink-0 text-center text-2xs font-semibold text-faint">출석</span>
                <span className="w-[7rem] shrink-0 text-2xs font-semibold text-faint">사유</span>
                <span className="w-9 shrink-0" />
              </div>

              {students.map((student, index) => (
                <div
                  key={student.id}
                  className="rounded-xl border border-line-soft bg-canvas/40 p-2.5 transition focus-within:border-brand-200 focus-within:bg-white"
                >
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-2">
                    <span className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-2xs font-semibold text-faint ring-1 ring-line md:flex">
                      {index + 1}
                    </span>

                    <div className="grid grid-cols-2 gap-2 md:contents">
                      <label className="flex flex-col gap-1 md:block">
                        <span className="text-2xs font-semibold text-faint md:hidden">학년</span>
                        <Input
                          aria-label="학년"
                          placeholder="학년"
                          value={student.grade}
                          onChange={(e) => handleUpdateStudent(student.id, "grade", e.target.value)}
                          className="h-10 w-full text-center text-[13px] md:w-[4.5rem]"
                        />
                      </label>
                      <label className="flex flex-col gap-1 md:block">
                        <span className="text-2xs font-semibold text-faint md:hidden">반</span>
                        <Input
                          aria-label="반"
                          placeholder="반"
                          value={student.classGroup}
                          onChange={(e) => handleUpdateStudent(student.id, "classGroup", e.target.value)}
                          className="h-10 w-full text-center text-[13px] md:w-[4.5rem]"
                        />
                      </label>
                    </div>

                    <label className="flex flex-col gap-1 md:block md:min-w-0 md:flex-1">
                      <span className="text-2xs font-semibold text-faint md:hidden">이름</span>
                      <Input
                        aria-label="이름"
                        placeholder="이름"
                        value={student.name}
                        onChange={(e) => handleUpdateStudent(student.id, "name", e.target.value)}
                        className="h-10 w-full text-[13.5px] font-medium"
                      />
                    </label>

                    <div className="flex items-center gap-2 md:contents">
                      <label
                        className={`inline-flex h-10 w-[5.75rem] shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 rounded-xl border text-[13px] font-semibold transition ${
                          student.isAttended
                            ? "border-brand-200 bg-brand-50 text-brand-800"
                            : "border-line bg-white text-muted hover:bg-canvas"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={student.isAttended}
                          onChange={(e) => handleUpdateStudent(student.id, "isAttended", e.target.checked)}
                          className="sr-only"
                        />
                        <span
                          aria-hidden
                          className={`flex h-4 w-4 items-center justify-center rounded-[5px] border transition ${
                            student.isAttended
                              ? "border-brand-600 bg-brand-600 text-white"
                              : "border-line-strong bg-white"
                          }`}
                        >
                          {student.isAttended && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        출석
                      </label>
                      <Input
                        aria-label="결석 사유"
                        placeholder="사유 (선택)"
                        value={student.reason || ""}
                        onChange={(e) => handleUpdateStudent(student.id, "reason", e.target.value)}
                        className="h-10 min-w-0 flex-1 text-[13px] md:w-[7rem] md:flex-none"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label="학생 삭제"
                        className="shrink-0 text-faint hover:bg-red-50 hover:text-red-600"
                        onClick={() => handleRemoveStudent(student.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}

              {students.length === 0 && (
                <div className="rounded-xl border border-dashed border-line-strong/70 px-4 py-7 text-center">
                  <p className="text-[13px] font-semibold text-ink-soft">명단이 비어 있습니다</p>
                  <p className="mt-0.5 text-xs text-muted">
                    부서를 선택하거나 &lsquo;명단 추가&rsquo;를 눌러 학생을 등록해 주세요.
                  </p>
                </div>
              )}
            </div>
          )}
        </SectionCard>

        <SectionCard
          icon={Clock}
          step="04"
          title="주중 심방 일정"
          description="이번 주에 심방할 가정과 내용을 적어 주세요."
          action={
            <Button type="button" size="sm" variant="outline" onClick={addSchedule}>
              <Plus className="h-4 w-4" />
              일정 추가
            </Button>
          }
        >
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
                    aria-label="심방 대상자"
                    placeholder="심방 대상자"
                    className="h-10 flex-1"
                    value={schedule.target}
                    onChange={(e) => updateSchedule(index, "target", e.target.value)}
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
                  aria-label="심방 내용"
                  placeholder="심방 내용 (간략히)"
                  className="mt-2 h-10 text-[13px]"
                  value={schedule.description}
                  onChange={(e) => updateSchedule(index, "description", e.target.value)}
                />
              </div>
            ))}

            {schedules.length === 0 && (
              <div className="rounded-xl border border-dashed border-line-strong/70 px-4 py-6 text-center text-xs text-muted">
                등록된 심방 일정이 없습니다.
              </div>
            )}
          </div>
        </SectionCard>

        <SectionCard
          icon={Wallet}
          step="05"
          title="출석 통계 및 헌금"
          description="예배 후 집계된 인원과 주일헌금을 적어 주세요."
        >
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <Field label="학생" required>
              <div className="relative">
                <Input
                  type="number"
                  min="0"
                  required
                  inputMode="numeric"
                  value={attStudent}
                  onChange={(e) => setAttStudent(e.target.value)}
                  className="pr-9 text-right tabular"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-faint">
                  명
                </span>
              </div>
            </Field>
            <Field label="교사" required>
              <div className="relative">
                <Input
                  type="number"
                  min="0"
                  required
                  inputMode="numeric"
                  value={attTeacher}
                  onChange={(e) => setAttTeacher(e.target.value)}
                  className="pr-9 text-right tabular"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-faint">
                  명
                </span>
              </div>
            </Field>
            <Field label="새가족" required>
              <div className="relative">
                <Input
                  type="number"
                  min="0"
                  required
                  inputMode="numeric"
                  value={attNewcomer}
                  onChange={(e) => setAttNewcomer(e.target.value)}
                  className="pr-9 text-right tabular"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-faint">
                  명
                </span>
              </div>
            </Field>
            <Field label="주일헌금">
              <div className="relative">
                <Input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  placeholder="0"
                  value={offering}
                  onChange={(e) => setOffering(e.target.value)}
                  className="pr-9 text-right tabular"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-medium text-faint">
                  원
                </span>
              </div>
            </Field>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl bg-brand-50/70 px-3.5 py-3 ring-1 ring-inset ring-brand-100">
            <span className="text-[12.5px] font-semibold text-brand-800">총 출석 인원</span>
            <span className="tabular text-[15px] font-bold text-brand-900">
              {totalAttendance}
              <span className="ml-0.5 text-xs font-semibold text-brand-700">명</span>
            </span>
          </div>
        </SectionCard>

        <SectionCard
          icon={NotebookPen}
          step="06"
          title="주간 사역 보고 및 기도 제목"
          description="이번 주 활동과 다음 주 계획, 기도 제목을 자유롭게 적어 주세요."
        >
          <Textarea
            placeholder="이번 주 주요 활동 내역, 다음 주 계획, 그리고 기도 제목을 자유롭게 작성해 주세요."
            className="min-h-[9.5rem]"
            required
            value={ministryReport}
            onChange={(e) => setMinistryReport(e.target.value)}
          />
        </SectionCard>

        <SectionCard
          icon={Lock}
          step="07"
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
