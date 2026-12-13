"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { db } from "@/lib/firebase";
import { collection, getDocs, addDoc, query, where, Timestamp } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { isSmallGroupTargetDept, isYoungAdultDept, extractMemberGroup, formatGroupLabel } from "@/lib/utils";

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
            .map(doc => ({
              id: doc.id,
              name: doc.data().name || "",
              type: doc.data().type || ""
            }))
            .filter(dept => isSmallGroupTargetDept(dept))
            .map(({ id, name }) => ({ id, name }));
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
          setErrorMessage("교구 및 부서 목록을 불러오는 중 오류가 발생했습니다: " + (error?.message || error));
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
      if (!selectedDept) {
        setAllDeptMembers([]);
        setAreas([]);
        setMembers([]);
        setSelectedArea("");
        return;
      }
      setIsLoadingMembers(true);
      try {
        const selectedDeptObj = departments.find(d => d.id === selectedDept);
        const selectedDeptName = selectedDeptObj?.name || "";
        const q = query(collection(db, "members"), where("department_id", "==", selectedDept));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          const fetched = snapshot.docs.map(doc => {
            const data = doc.data();
            const groupName = extractMemberGroup(data);
            return {
              id: doc.id,
              name: (data.name || "").trim(),
              area: groupName === "알수없음" && selectedDeptName ? selectedDeptName : groupName
            };
          });
          setAllDeptMembers(fetched);

          // 구역/소그룹 목록 자연정렬 추출 (예: 1구역, 2구역, 10구역, 효빈셀 등)
          const uniqueAreas = Array.from(
            new Set(fetched.map(doc => doc.area || "알수없음").filter(Boolean))
          ).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
          setAreas(uniqueAreas);
        } else {
          setAllDeptMembers([]);
          // 청년/3040/신혼부부 등 부서 단위로 아직 세부 구역 명단이 없을 경우 부서 자체를 선택 가능하도록 제공
          if (selectedDeptName && isYoungAdultDept(selectedDeptName)) {
            setAreas([selectedDeptName]);
          } else {
            setAreas([]);
          }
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
  }, [selectedDept, departments]);

  // 3. 구역 선택 시 메모리에서 0초 만에 즉시 필터링 (네트워크 요청 제거 & 인덱스 에러 방지)
  useEffect(() => {
    if (!selectedArea || allDeptMembers.length === 0) {
      setMembers([]);
      return;
    }

    const filtered = allDeptMembers
      .filter(m => (m.area || "알수없음") === selectedArea)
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDept || !selectedArea) {
      alert("교구 및 부서와 구역 및 부서를 선택해주세요.");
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

            {/* 상단: 교구 및 부서 / 구역 및 부서 선택 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">교구 및 부서</label>
                <Select 
                  required
                  value={selectedDept}
                  onChange={handleDeptChange}
                  disabled={isLoadingDepts}
                  placeholder={isLoadingDepts ? "교구 및 부서를 불러오는 중..." : "교구 및 부서를 선택해주세요"}
                  options={departments.map(d => ({ label: d.name, value: d.id }))}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">구역 및 부서 선택</label>
                <Select 
                  required
                  value={selectedArea}
                  onChange={e => setSelectedArea(e.target.value)}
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
                  options={areas.map(a => {
                    const areaStr = String(a);
                    const deptName = departments.find(d => d.id === selectedDept)?.name || "";
                    const formatted = formatGroupLabel(areaStr, deptName);
                    return {
                      label: formatted.endsWith("구역") && !areaStr.includes("구역") ? `${areaStr} 구역` : formatted,
                      value: areaStr
                    };
                  })}
                />
              </div>
            </div>

            {/* 성도 로딩 중 스피너 */}
            {isLoadingMembers && (
              <div className="flex items-center justify-center p-6 bg-slate-50 border border-slate-100 rounded-lg text-slate-500 text-sm">
                <Loader2 className="w-4 h-4 mr-2 animate-spin text-primary" />
                성도 및 구역/부서 데이터를 불러오는 중입니다...
              </div>
            )}

            {/* 중단: 모임 인원 (자동 계산으로 변경되어 입력란 삭제) */}

            {/* 명단 출결 리스트 */}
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
