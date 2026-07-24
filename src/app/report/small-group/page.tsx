"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { db } from "@/lib/firebase";
import { collection, getDocs, addDoc, query, where, orderBy, Timestamp } from "firebase/firestore";
import { useRouter } from "next/navigation";

type AttendanceRecord = {
  memberId: string;
  status: "present" | "absent" | "";
  notes: string;
};

export default function SmallGroupReport() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // 데이터 상태
  const [departments, setDepartments] = useState<{id: string, name: string}[]>([]);
  const [areas, setAreas] = useState<string[]>([]);
  const [members, setMembers] = useState<{id: string, name: string}[]>([]);
  
  // 폼 상태
  const [reportDate, setReportDate] = useState("");
  const [author, setAuthor] = useState("");
  const [selectedDept, setSelectedDept] = useState("");
  const [selectedArea, setSelectedArea] = useState("");
  const [attendances, setAttendances] = useState<Record<string, AttendanceRecord>>({});
  
  // 소그룹 특화 폼 상태
  const [ministryReport, setMinistryReport] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    async function fetchDepartments() {
      const q = query(collection(db, "departments"), where("type", "==", "parish"), orderBy("name"));
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        setDepartments(snapshot.docs.map(doc => ({ id: doc.id, name: doc.data().name })));
      }
    }
    fetchDepartments();
  }, []);

  useEffect(() => {
    async function fetchAreas() {
      if (!selectedDept) {
        setAreas([]);
        return;
      }
      try {
        const q = query(collection(db, "members"), where("department_id", "==", selectedDept));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          const uniqueAreas = Array.from(new Set(snapshot.docs.map(doc => doc.data().area || "알수없음"))).sort();
          setAreas(uniqueAreas);
        } else {
          setAreas([]);
        }
      } catch (error: any) {
        console.error("fetchAreas error:", error);
        alert("구역을 불러오는 중 에러가 발생했습니다: " + error.message);
      }
    }
    fetchAreas();
  }, [selectedDept]);

  useEffect(() => {
    async function fetchMembers() {
      if (!selectedDept || !selectedArea) {
        setMembers([]);
        return;
      }
      try {
        const q = query(
          collection(db, "members"), 
          where("department_id", "==", selectedDept), 
          where("area", "==", selectedArea), 
          orderBy("name")
        );
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          const fetchedMembers = snapshot.docs.map(doc => ({ id: doc.id, name: doc.data().name }));
          setMembers(fetchedMembers);
          // Reset attendances
          const initAtt: Record<string, AttendanceRecord> = {};
          fetchedMembers.forEach(m => {
            initAtt[m.id] = { memberId: m.id, status: "", notes: "" };
          });
          setAttendances(initAtt);
        } else {
          setMembers([]);
        }
      } catch (error: any) {
        console.error("Firebase Index Error:", error);
        alert("데이터베이스 색인(Index)이 필요합니다. 브라우저 개발자 도구(F12)의 Console 탭에서 빨간색 에러 메시지 안의 URL을 클릭해 색인을 생성해주세요!\n\n에러 내용: " + error.message);
      }
    }
    fetchMembers();
  }, [selectedDept, selectedArea]);

  const handleDeptChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedDept(e.target.value);
    setSelectedArea("");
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDept || !selectedArea) {
      alert("교구와 구역을 선택해주세요.");
      return;
    }
    
    setIsSubmitting(true);
    
    try {
      const deptName = departments.find(d => d.id === selectedDept)?.name || "알 수 없음";
      
      const presentCount = Object.values(attendances).filter(att => att.status === 'present').length;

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
        await Promise.all(attendanceInserts.map(att => addDoc(collection(db, "small_group_attendance_records"), att)));
      }

      setIsSubmitting(false);
      alert("소그룹 보고서 제출이 완료되었습니다.");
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
          <CardTitle className="text-xl text-amber-800">소그룹 보고서 작성</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-8">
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
                  placeholder="교구를 선택해주세요"
                  options={departments.map(d => ({ label: d.name, value: d.id }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">구역 선택</label>
                <Select 
                  required
                  value={selectedArea}
                  onChange={e => setSelectedArea(e.target.value)}
                  disabled={!selectedDept}
                  placeholder="구역을 선택해주세요"
                  options={areas.map(a => {
                    const areaStr = String(a);
                    return { label: areaStr.includes('구역') ? areaStr : `${areaStr} 구역`, value: areaStr };
                  })}
                />
              </div>
            </div>

            {/* 중단: 모임 인원 (자동 계산으로 변경되어 입력란 삭제) */}

            {/* 명단 출결 리스트 */}
            {selectedArea && (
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

            {/* 하단: 보고 사항 */}
            <div className="space-y-2">
              <label className="text-sm font-medium">보고 사항 (심방 요청 및 기도제목)</label>
              <textarea 
                className="w-full min-h-[150px] p-3 text-sm rounded-md border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900 resize-y"
                placeholder="소그룹 모임 내용, 심방이 필요한 사항이나 기도제목 등을 자세히 적어주세요."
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

            <Button type="submit" className="w-full bg-amber-600 hover:bg-amber-700" size="lg" disabled={isSubmitting}>
              {isSubmitting ? "제출 중..." : "제출하기"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
