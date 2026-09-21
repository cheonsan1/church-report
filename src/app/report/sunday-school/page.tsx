"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { db } from "@/lib/firebase";
import { collection, getDocs, addDoc, query, where, orderBy, Timestamp } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2 } from "lucide-react";

type Schedule = {
  dayOfWeek: string;
  target: string;
  description: string;
};

export default function SundaySchoolReport() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [departments, setDepartments] = useState<{id: string, name: string}[]>([]);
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

  const [students, setStudents] = useState<{id: string, grade: string, classGroup: string, name: string, isAttended: boolean, reason: string}[]>([]);
  const [schedules, setSchedules] = useState<Schedule[]>([]);

  useEffect(() => {
    async function fetchDepartments() {
      setIsLoadingDepts(true);
      setErrorMessage(null);
      try {
        const q = query(collection(db, "departments"), where("type", "==", "sunday_school"));
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          const list = snapshot.docs.map(doc => ({ id: doc.id, name: doc.data().name || "" }));
          list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
          setDepartments(list);
        } else {
          setDepartments([]);
        }
      } catch (error: any) {
        console.error("Failed to fetch departments", error);
        if (error?.code === "permission-denied") {
          setErrorMessage("Firebase Firestore 보안 규칙 만료로 접근이 차단되었습니다(permission-denied). Firebase 콘솔에서 규칙을 수정해주세요.");
        } else {
          setErrorMessage("부서 목록을 불러오는 중 오류가 발생했습니다: " + (error?.message || error));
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
          const fetchedStudents = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
              id: doc.id,
              grade: data.grade || "",
              classGroup: data.classGroup || "",
              name: data.name || "",
              isAttended: true,
              reason: ""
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
    setStudents([...students, { id: Date.now().toString(), grade: "", classGroup: "", name: "", isAttended: true, reason: "" }]);
  };

  const handleUpdateStudent = (id: string, field: string, value: string | boolean) => {
    setStudents(students.map(s => s.id === id ? { ...s, [field]: value } : s));
  };

  const handleRemoveStudent = (id: string) => {
    setStudents(students.filter(s => s.id !== id));
  };

  const addSchedule = () => {
    setSchedules(prev => [...prev, { dayOfWeek: "월", target: "", description: "" }]);
  };

  const updateSchedule = (index: number, field: keyof Schedule, value: string) => {
    const newSchedules = [...schedules];
    newSchedules[index] = { ...newSchedules[index], [field]: value };
    setSchedules(newSchedules);
  };

  const removeSchedule = (index: number) => {
    setSchedules(prev => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const deptName = departments.find(d => d.id === selectedDept)?.name || '알 수 없음';
      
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
        created_at: Timestamp.now()
      });
      const reportId = reportRef.id;

      const scheduleInserts = schedules
        .filter(s => s.target.trim() !== "")
        .map(s => ({
          report_id: reportId,
          department_id: selectedDept,
          department_name: deptName,
          type: "sunday_school",
          day_of_week: s.dayOfWeek,
          target: s.target,
          description: s.description,
          created_at: Timestamp.now()
        }));
      
      if (scheduleInserts.length > 0) {
        await Promise.all(scheduleInserts.map(s => addDoc(collection(db, "visitation_schedules"), s)));
      }

      setIsSubmitting(false);
      alert("주일학교 보고서 제출이 완료되었습니다.");
      router.push("/");
    } catch (error: any) {
      setIsSubmitting(false);
      alert("오류가 발생했습니다: " + error.message);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">주일학교 보고서 작성</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {errorMessage && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
                <p className="font-semibold mb-1">⚠️ 데이터베이스 접근 권한 오류</p>
                <p>{errorMessage}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">일시 (주일)</label>
                <Input type="date" required value={reportDate} onChange={e => setReportDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">부서 선택</label>
                <Select 
                  required
                  value={selectedDept}
                  onChange={e => setSelectedDept(e.target.value)}
                  disabled={isLoadingDepts}
                  placeholder={isLoadingDepts ? "부서를 불러오는 중..." : "부서를 선택해주세요"}
                  options={departments.map(d => ({ label: d.name, value: d.id }))}
                />
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">예배 담당자</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">작성자</label>
                  <Input placeholder="이름 입력" required value={author} onChange={e => setAuthor(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">설교자</label>
                  <Input placeholder="이름 입력" required value={preacher} onChange={e => setPreacher(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">사회자</label>
                  <Input placeholder="이름 입력" value={presider} onChange={e => setPresider(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">기도자</label>
                  <Input placeholder="이름 입력" value={prayer} onChange={e => setPrayer(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">찬양 인도자</label>
                  <Input placeholder="이름 입력" value={praiseLeader} onChange={e => setPraiseLeader(e.target.value)} />
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-lg font-semibold">학생 출결 체크</h3>
                <Button type="button" size="sm" variant="outline" onClick={handleAddStudent}>
                  <Plus className="w-4 h-4 mr-1" /> 명단 추가
                </Button>
              </div>

              {isLoadingStudents && (
                <div className="flex items-center justify-center p-6 bg-slate-50 border border-slate-100 rounded-lg text-slate-500 text-sm">
                  <Loader2 className="w-4 h-4 mr-2 animate-spin text-primary" />
                  학생 명단을 불러오는 중입니다...
                </div>
              )}

              {!isLoadingStudents && (
                <div className="space-y-2">
                {students.map(student => (
                  <div key={student.id} className="flex items-center gap-2 bg-slate-50 p-2 rounded-md border border-slate-100">
                    <Input 
                      className="w-20"
                      placeholder="학년" 
                      value={student.grade}
                      onChange={e => handleUpdateStudent(student.id, "grade", e.target.value)}
                    />
                    <Input 
                      className="w-20"
                      placeholder="반" 
                      value={student.classGroup}
                      onChange={e => handleUpdateStudent(student.id, "classGroup", e.target.value)}
                    />
                    <Input 
                      className="flex-1"
                      placeholder="이름" 
                      value={student.name}
                      onChange={e => handleUpdateStudent(student.id, "name", e.target.value)}
                    />
                    <label className="flex items-center gap-1 text-sm font-medium cursor-pointer whitespace-nowrap ml-2">
                      <input 
                        type="checkbox" 
                        checked={student.isAttended}
                        onChange={e => handleUpdateStudent(student.id, "isAttended", e.target.checked)}
                        className="w-4 h-4"
                      />
                      출석
                    </label>
                    <Input 
                      className="w-24 ml-2"
                      placeholder="사유 (선택)" 
                      value={student.reason || ""}
                      onChange={e => handleUpdateStudent(student.id, "reason", e.target.value)}
                    />
                    <Button 
                      type="button"
                      variant="ghost" 
                      size="sm" 
                      className="h-8 px-2 text-red-500 hover:text-red-600 hover:bg-red-50 ml-1"
                      onClick={() => handleRemoveStudent(student.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {students.length === 0 && (
                  <div className="text-center text-slate-500 text-sm py-4 border border-dashed rounded-md">
                    '명단 추가' 버튼을 눌러 학생을 추가해주세요.
                  </div>
                )}
              </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-lg font-semibold">주중 심방 일정</h3>
                <Button type="button" size="sm" variant="outline" onClick={addSchedule}>
                  <Plus className="w-4 h-4 mr-1" /> 일정 추가
                </Button>
              </div>
              <div className="space-y-2">
                {schedules.map((schedule, index) => (
                  <div key={index} className="flex gap-2">
                    <Select 
                      className="w-24"
                      value={schedule.dayOfWeek}
                      onChange={e => updateSchedule(index, "dayOfWeek", e.target.value)}
                      options={[
                        { label: "월", value: "월" },
                        { label: "화", value: "화" },
                        { label: "수", value: "수" },
                        { label: "목", value: "목" },
                        { label: "금", value: "금" },
                        { label: "토", value: "토" },
                        { label: "주일", value: "주일" },
                      ]}
                    />
                    <Input 
                      placeholder="심방 대상자" 
                      className="w-32"
                      value={schedule.target}
                      onChange={e => updateSchedule(index, "target", e.target.value)}
                    />
                    <Input 
                      placeholder="심방 내용 (간략히)" 
                      className="flex-1"
                      value={schedule.description}
                      onChange={e => updateSchedule(index, "description", e.target.value)}
                    />
                    <Button 
                      type="button"
                      variant="ghost" 
                      size="sm" 
                      className="text-red-500 hover:text-red-600 hover:bg-red-50"
                      onClick={() => removeSchedule(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {schedules.length === 0 && (
                  <div className="text-center text-slate-500 text-sm py-4 border border-dashed rounded-md">
                    등록된 심방 일정이 없습니다.
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="text-lg font-semibold border-b pb-2">출석 통계 및 헌금</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">학생 (명)</label>
                  <Input type="number" min="0" required value={attStudent} onChange={e => setAttStudent(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">교사 (명)</label>
                  <Input type="number" min="0" required value={attTeacher} onChange={e => setAttTeacher(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">새가족 (명)</label>
                  <Input type="number" min="0" required value={attNewcomer} onChange={e => setAttNewcomer(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-blue-600">주일헌금 (원)</label>
                  <Input type="number" min="0" placeholder="0" value={offering} onChange={e => setOffering(e.target.value)} />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium border-b pb-2 block text-lg font-semibold mb-4">
                주간 사역 보고 및 기도 제목
              </label>
              <Textarea 
                placeholder="이번 주 주요 활동 내역, 다음 주 계획, 그리고 기도 제목을 자유롭게 작성해 주세요." 
                className="min-h-[150px]"
                required 
                value={ministryReport}
                onChange={e => setMinistryReport(e.target.value)}
              />
            </div>

            <div className="space-y-2 bg-slate-50 p-4 rounded-lg border border-slate-200">
              <label className="text-sm font-semibold flex items-center text-slate-700">
                비밀번호 (수정/삭제용)
              </label>
              <p className="text-xs text-slate-500 mb-2">추후 보고서를 수정하거나 삭제할 때 필요한 비밀번호(숫자 4자리 등)를 입력해주세요.</p>
              <Input 
                type="password" 
                placeholder="비밀번호 입력" 
                required 
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="max-w-[200px]"
              />
            </div>

            <Button type="submit" className="w-full" size="lg" disabled={isSubmitting}>
              {isSubmitting ? "제출 중..." : "제출하기"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

