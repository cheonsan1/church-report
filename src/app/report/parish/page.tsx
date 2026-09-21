"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { db } from "@/lib/firebase";
import { collection, getDocs, addDoc, query, where, orderBy, Timestamp } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Loader2 } from "lucide-react";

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

export default function ParishReport() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // 데이터 상태
  const [departments, setDepartments] = useState<{id: string, name: string}[]>([]);
  const [allDeptMembers, setAllDeptMembers] = useState<MemberItem[]>([]);
  const [areas, setAreas] = useState<string[]>([]);
  const [members, setMembers] = useState<MemberItem[]>([]);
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
          const list = snapshot.docs.map(doc => ({ id: doc.id, name: doc.data().name || "" }));
          list.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
          setDepartments(list);
        } else {
          setDepartments([]);
        }
      } catch (error: any) {
        console.error("fetchDepartments error:", error);
        if (error?.code === "permission-denied") {
          setErrorMessage("Firebase Firestore 보안 규칙 만료로 접근이 차단되었습니다(permission-denied). Firebase 콘솔에서 규칙을 수정해주세요.");
        } else {
          setErrorMessage("교구 목록을 불러오는 중 오류가 발생했습니다: " + (error?.message || error));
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
      if (!selectedDept) {
        setAllDeptMembers([]);
        setAreas([]);
        setMembers([]);
        setSelectedArea("");
        return;
      }
      setIsLoadingMembers(true);
      try {
        const q = query(collection(db, "members"), where("department_id", "==", selectedDept));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          const fetched = snapshot.docs.map(doc => ({
            id: doc.id,
            name: (doc.data().name || "").trim(),
            area: (doc.data().area || "").trim()
          }));
          setAllDeptMembers(fetched);

          // 구역 목록 자연정렬 추출 (예: 1구역, 2구역, 10구역 순)
          const uniqueAreas = Array.from(
            new Set(fetched.map(m => m.area).filter(Boolean))
          ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
          setAreas(uniqueAreas);
        } else {
          setAllDeptMembers([]);
          setAreas([]);
          setMembers([]);
        }
      } catch (error: any) {
        console.error("fetchDeptMembers error:", error);
        alert("성도 명단을 불러오는 중 오류가 발생했습니다: " + error.message);
      } finally {
        setIsLoadingMembers(false);
      }
    }
    fetchDeptMembers();
  }, [selectedDept]);

  // 3. 구역 선택 시 메모리에서 0초 만에 즉시 필터링 (네트워크 요청 제거 & 인덱스 에러 방지)
  useEffect(() => {
    if (!selectedArea || allDeptMembers.length === 0) {
      setMembers([]);
      return;
    }

    const filtered = allDeptMembers
      .filter(m => m.area === selectedArea)
      .sort((a, b) => a.name.localeCompare(b.name));

    setMembers(filtered);

    // 출결 초기화 (기존에 입력한 값이 있으면 유지)
    setAttendances(prev => {
      const initAtt: Record<string, AttendanceRecord> = {};
      filtered.forEach(m => {
        initAtt[m.id] = prev[m.id] || { memberId: m.id, status: "", notes: "" };
      });
      return initAtt;
    });
  }, [selectedArea, allDeptMembers]);

  const handleDeptChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedDept(e.target.value);
    setSelectedArea("");
    setMembers([]);
  };

  const updateAttendance = (memberId: string, field: keyof AttendanceRecord, value: string) => {
    setAttendances(prev => ({
      ...prev,
      [memberId]: {
        ...prev[memberId],
        [field]: value,
      }
    }));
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
    if (!selectedDept || !selectedArea) {
      alert("교구와 구역을 선택해주세요.");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const deptName = departments.find(d => d.id === selectedDept)?.name || "알 수 없음";

      // 1. parish_reports 인서트
      const reportRef = await addDoc(collection(db, "parish_reports"), {
        department_id: selectedDept,
        department_name: deptName,
        area: selectedArea,
        report_date: reportDate,
        author: author,
        password: password,
        created_at: Timestamp.now()
      });
      const reportId = reportRef.id;

      // 2. 출결 기록 인서트
      const attendanceInserts = Object.values(attendances)
        .filter(att => att.status !== "") // 상태가 기록된 것만
        .map(att => ({
          report_id: reportId,
          member_id: att.memberId,
          member_name: members.find(m => m.id === att.memberId)?.name || "",
          status: att.status,
          notes: att.notes
        }));
      
      if (attendanceInserts.length > 0) {
        await Promise.all(attendanceInserts.map(att => addDoc(collection(db, "attendance_records"), att)));
      }

      // 3. 심방 일정 인서트
      const scheduleInserts = schedules
        .filter(s => s.target.trim() !== "")
        .map(s => ({
          report_id: reportId,
          day_of_week: s.dayOfWeek,
          target: s.target,
          description: s.description,
          created_at: Timestamp.now()
        }));
      
      if (scheduleInserts.length > 0) {
        await Promise.all(scheduleInserts.map(s => addDoc(collection(db, "visitation_schedules"), s)));
      }

      setIsSubmitting(false);
      alert("교구 보고서 제출이 완료되었습니다.");
      router.push("/");
    } catch (error: any) {
      alert("보고서 저장 중 오류가 발생했습니다: " + error.message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">교구 보고서 작성</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-8">
            {errorMessage && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-md text-red-700 text-sm">
                <p className="font-semibold mb-1">⚠️ 데이터베이스 접근 권한 오류</p>
                <p>{errorMessage}</p>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">일시</label>
                <Input type="date" required value={reportDate} onChange={e => setReportDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">작성자</label>
                <Input placeholder="이름 입력" required value={author} onChange={e => setAuthor(e.target.value)} />
              </div>
            </div>

            {/* 상단: 교구/구역 선택 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">교구 선택</label>
                <Select 
                  required
                  value={selectedDept}
                  onChange={handleDeptChange}
                  disabled={isLoadingDepts}
                  placeholder={isLoadingDepts ? "교구를 불러오는 중..." : "교구를 선택해주세요"}
                  options={departments.map(d => ({ label: d.name, value: d.id }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">구역 선택</label>
                <Select 
                  required
                  value={selectedArea}
                  onChange={e => setSelectedArea(e.target.value)}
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
                  options={areas.map(a => {
                    const areaStr = String(a);
                    return { label: areaStr.includes('구역') ? areaStr : `${areaStr} 구역`, value: areaStr };
                  })}
                />
              </div>
            </div>

            {/* 교구 성도 로딩 중 스피너 */}
            {isLoadingMembers && (
              <div className="flex items-center justify-center p-6 bg-slate-50 border border-slate-100 rounded-lg text-slate-500 text-sm">
                <Loader2 className="w-4 h-4 mr-2 animate-spin text-primary" />
                교구 성도 및 구역 데이터를 불러오는 중입니다...
              </div>
            )}

            {/* 중단: 명단 출결 리스트 */}
            {selectedArea && !isLoadingMembers && (
              <div className="space-y-4">
                <h3 className="text-lg font-semibold border-b pb-2">성도 출결 및 유고사항</h3>
                {members.length === 0 ? (
                  <p className="text-sm text-slate-500">등록된 성도가 없습니다.</p>
                ) : (
                  <div className="space-y-4">
                    {members.map(member => (
                      <div key={member.id} className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 border border-slate-100 rounded-md bg-slate-50/50">
                        <div className="w-24 font-medium">{member.name}</div>
                        
                        <div className="flex gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => updateAttendance(member.id, 'status', 'present')}
                            className={`px-4 py-1.5 text-sm rounded-md border transition-colors ${
                              attendances[member.id]?.status === 'present' 
                                ? 'bg-primary text-white border-primary' 
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            출석
                          </button>
                          <button
                            type="button"
                            onClick={() => updateAttendance(member.id, 'status', 'absent')}
                            className={`px-4 py-1.5 text-sm rounded-md border transition-colors ${
                              attendances[member.id]?.status === 'absent' 
                                ? 'bg-red-500 text-white border-red-500' 
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            결석
                          </button>
                        </div>

                        <div className="flex-1">
                          <Input 
                            placeholder="유고사항 입력 (결석 사유 등)" 
                            value={attendances[member.id]?.notes || ""}
                            onChange={(e) => updateAttendance(member.id, 'notes', e.target.value)}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 하단: 심방 일정 */}
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b pb-2">
                <h3 className="text-lg font-semibold">주중 심방 일정</h3>
                <Button type="button" variant="outline" size="sm" onClick={addSchedule}>
                  <Plus className="w-4 h-4 mr-1" />
                  추가하기
                </Button>
              </div>
              
              {schedules.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-4 bg-slate-50 rounded-md">
                  등록된 심방 일정이 없습니다.
                </p>
              ) : (
                <div className="space-y-3">
                  {schedules.map((schedule, index) => (
                    <div key={index} className="flex items-start gap-2 sm:gap-4 p-3 border border-slate-200 rounded-md">
                      <Select
                        className="w-24 shrink-0"
                        value={schedule.dayOfWeek}
                        onChange={(e) => updateSchedule(index, 'dayOfWeek', e.target.value)}
                        options={[
                          { label: '월', value: '월' },
                          { label: '화', value: '화' },
                          { label: '수', value: '수' },
                          { label: '목', value: '목' },
                          { label: '금', value: '금' },
                          { label: '토', value: '토' },
                          { label: '일', value: '일' },
                        ]}
                      />
                      <div className="flex-1 space-y-2">
                        <Input 
                          placeholder="대상 (예: 김성도 가정)" 
                          value={schedule.target}
                          onChange={(e) => updateSchedule(index, 'target', e.target.value)}
                          required
                        />
                        <Input 
                          placeholder="상세 내용" 
                          value={schedule.description}
                          onChange={(e) => updateSchedule(index, 'description', e.target.value)}
                        />
                      </div>
                      <Button 
                        type="button" 
                        variant="ghost" 
                        size="sm" 
                        className="text-red-500 hover:text-red-700 hover:bg-red-50"
                        onClick={() => removeSchedule(index)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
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
