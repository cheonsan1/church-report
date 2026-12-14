"use client";

import { useState } from "react";
import {
  Building2,
  Eye,
  EyeOff,
  FolderTree,
  KeyRound,
  LoaderCircle,
  PenLine,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  UserRound,
  Users,
} from "lucide-react";
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { extractMemberGroup, formatGroupLabel, getErrorCode, getErrorMessage, isYoungAdultDept } from "@/lib/utils";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { LoginGate } from "@/components/layout/LoginGate";
import { PageHeader } from "@/components/layout/PageHeader";

type Department = {
  id: string;
  name: string;
  type: string;
};

type Member = {
  id: string;
  name: string;
  area: string;
  department_id: string;
  grade?: string;
  classGroup?: string;
};

export default function AdminPage() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [isCheckingLogin, setIsCheckingLogin] = useState(false);

  const [adminPassSetting, setAdminPassSetting] = useState("");
  const [viewerPassSetting, setViewerPassSetting] = useState("");
  const [showAdminPass, setShowAdminPass] = useState(false);
  const [showViewerPass, setShowViewerPass] = useState(false);
  const [isSavingPass, setIsSavingPass] = useState(false);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchDeptId, setSearchDeptId] = useState("all");
  const [searchArea, setSearchArea] = useState("all");

  // 새 성도 추가용 상태
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberArea, setNewMemberArea] = useState("");
  const [newMemberGrade, setNewMemberGrade] = useState("");
  const [newMemberClassGroup, setNewMemberClassGroup] = useState("");
  const [newMemberDeptId, setNewMemberDeptId] = useState("");

  // 성도 수정용 상태
  const [editingMemberId, setEditingMemberId] = useState<string | null>(null);
  const [editMemberName, setEditMemberName] = useState("");
  const [editMemberArea, setEditMemberArea] = useState("");
  const [editMemberGrade, setEditMemberGrade] = useState("");
  const [editMemberClassGroup, setEditMemberClassGroup] = useState("");
  const [editMemberDeptId, setEditMemberDeptId] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function fetchData() {
    setErrorMessage(null);
    try {
      const deptQuery = query(collection(db, "departments"), orderBy("name"));
      const memQuery = query(collection(db, "members"), orderBy("name"));

      const [deptSnapshot, memSnapshot] = await Promise.all([getDocs(deptQuery), getDocs(memQuery)]);

      const depts = deptSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Department);
      const mems = memSnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Member);

      setDepartments(depts);
      setMembers(mems);
      const passDoc = await getDoc(doc(db, "settings", "passwords"));
      if (passDoc.exists()) {
        const data = passDoc.data();
        setAdminPassSetting(data.admin || "1234");
        setViewerPassSetting(data.viewer || "1234");
      } else {
        setAdminPassSetting("1234");
        setViewerPassSetting("1234");
      }
    } catch (error: unknown) {
      console.error("Fetch data error:", error);
      if (getErrorCode(error) === "permission-denied") {
        setErrorMessage(
          "Firebase Firestore 보안 규칙 만료 또는 권한 부족으로 데이터를 불러올 수 없습니다(permission-denied). Firebase 콘솔의 Firestore 보안 규칙을 업데이트해주세요."
        );
      } else {
        setErrorMessage("데이터를 불러오는 중 오류가 발생했습니다: " + getErrorMessage(error));
      }
    }
  }

  const handleUpdatePasswords = async () => {
    if (!adminPassSetting || !viewerPassSetting) {
      alert("비밀번호를 입력해주세요.");
      return;
    }

    setIsSavingPass(true);
    try {
      await setDoc(doc(db, "settings", "passwords"), {
        admin: adminPassSetting,
        viewer: viewerPassSetting,
      });
      alert("비밀번호가 성공적으로 변경되었습니다.");
    } catch (error: unknown) {
      alert("비밀번호 변경 실패: " + getErrorMessage(error));
    } finally {
      setIsSavingPass(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCheckingLogin(true);
    let realAdminPass = "1234";

    try {
      const passDoc = await getDoc(doc(db, "settings", "passwords"));
      if (passDoc.exists() && passDoc.data().admin) {
        realAdminPass = passDoc.data().admin;
      }
    } catch (error) {
      console.error("Error fetching password:", error);
    }

    setIsCheckingLogin(false);
    if (password === realAdminPass) {
      setIsAuthenticated(true);
      void fetchData();
    } else {
      alert("비밀번호가 틀렸습니다.");
    }
  };

  // === 부서 관련 함수 ===
  const handleAddDepartment = async (type: string) => {
    const name = window.prompt(`추가할 ${type === "sunday_school" ? "주일학교 부서" : "교구"} 이름을 입력하세요:`);
    if (!name || name.trim() === "") return;

    try {
      await addDoc(collection(db, "departments"), { name: name.trim(), type });
      fetchData();
    } catch (error: unknown) {
      alert("추가 실패: " + getErrorMessage(error));
    }
  };

  const handleEditDepartment = async (id: string, currentName: string) => {
    const newName = window.prompt("새로운 부서 이름을 입력하세요:", currentName);
    if (!newName || newName.trim() === "" || newName === currentName) return;

    try {
      await updateDoc(doc(db, "departments", id), { name: newName.trim() });
      fetchData();
    } catch (error: unknown) {
      alert("수정 실패: " + getErrorMessage(error));
    }
  };

  const handleDeleteDepartment = async (id: string, name: string) => {
    const confirmed = window.confirm(
      `정말 '${name}' 부서를 삭제하시겠습니까?\n이 부서에 소속된 명단과 보고서가 모두 삭제될 수 있습니다.`
    );
    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, "departments", id));
      fetchData();
    } catch (error: unknown) {
      alert("삭제 실패: " + getErrorMessage(error));
    }
  };

  // === 성도 관련 함수 ===
  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const isSundaySchool = departments.find((d) => d.id === newMemberDeptId)?.type === "sunday_school";

    if (!newMemberDeptId || !newMemberName) {
      alert("부서와 이름을 입력해주세요.");
      return;
    }

    if (isSundaySchool && (!newMemberGrade || !newMemberClassGroup)) {
      alert("학년과 반을 입력해주세요.");
      return;
    } else if (!isSundaySchool && !newMemberArea) {
      alert("구역을 입력해주세요.");
      return;
    }

    try {
      const data: Record<string, string> = {
        department_id: newMemberDeptId,
        name: newMemberName,
      };

      if (isSundaySchool) {
        data.grade = newMemberGrade;
        data.classGroup = newMemberClassGroup;
        data.area = ""; // 주일학교는 구역 없음
      } else {
        data.area = newMemberArea;
        data.grade = "";
        data.classGroup = "";
      }

      await addDoc(collection(db, "members"), data);
      setNewMemberName("");
      setNewMemberArea("");
      setNewMemberGrade("");
      setNewMemberClassGroup("");
      fetchData();
    } catch (error: unknown) {
      alert("추가 실패: " + getErrorMessage(error));
    }
  };

  const handleDeleteMember = async (id: string, name: string) => {
    const confirmed = window.confirm(`정말 ${name} 성도를 명단에서 삭제하시겠습니까?`);
    if (!confirmed) return;

    try {
      await deleteDoc(doc(db, "members", id));
      fetchData();
    } catch (error: unknown) {
      alert("삭제 실패: " + getErrorMessage(error));
    }
  };

  const startEditMember = (member: Member) => {
    setEditingMemberId(member.id);
    setEditMemberName(member.name);
    setEditMemberArea(member.area || "");
    setEditMemberGrade(member.grade || "");
    setEditMemberClassGroup(member.classGroup || "");
    setEditMemberDeptId(member.department_id);
  };

  const handleUpdateMember = async (id: string) => {
    const isSundaySchool = departments.find((d) => d.id === editMemberDeptId)?.type === "sunday_school";

    if (!editMemberDeptId || !editMemberName) {
      alert("부서와 이름을 입력해주세요.");
      return;
    }

    if (isSundaySchool && (!editMemberGrade || !editMemberClassGroup)) {
      alert("학년과 반을 입력해주세요.");
      return;
    } else if (!isSundaySchool && !editMemberArea) {
      alert("구역을 입력해주세요.");
      return;
    }

    try {
      const data: Record<string, string> = {
        department_id: editMemberDeptId,
        name: editMemberName,
      };

      if (isSundaySchool) {
        data.grade = editMemberGrade;
        data.classGroup = editMemberClassGroup;
        data.area = ""; // 주일학교는 구역 없음
      } else {
        data.area = editMemberArea;
        data.grade = "";
        data.classGroup = "";
      }

      await updateDoc(doc(db, "members", id), data);
      setEditingMemberId(null);
      fetchData();
    } catch (error: unknown) {
      alert("수정 실패: " + getErrorMessage(error));
    }
  };

  const filteredMembers = members.filter((m) => {
    const matchesName = m.name.includes(searchQuery);
    const matchesDept = searchDeptId === "all" || m.department_id === searchDeptId;
    const matchesArea = searchArea === "all" || m.area === searchArea;
    return matchesName && matchesDept && matchesArea;
  });

  const uniqueAreas = Array.from(
    new Set(
      members
        .filter((m) => searchDeptId === "all" || m.department_id === searchDeptId)
        .map((m) => m.area)
        .filter((a) => a)
    )
  ).sort((a, b) => {
    const numA = parseInt(a);
    const numB = parseInt(b);
    if (!isNaN(numA) && !isNaN(numB)) {
      return numA - numB;
    }
    return a.localeCompare(b);
  });

  const isNewMemberSundaySchool =
    departments.find((d) => d.id === newMemberDeptId)?.type === "sunday_school";
  const isEditMemberSundaySchool =
    departments.find((d) => d.id === editMemberDeptId)?.type === "sunday_school";

  const deptOptions = departments.map((d) => ({
    label: `${d.name} (${d.type === "parish" ? "교구" : "주일학교"})`,
    value: d.id,
  }));

  if (!isAuthenticated) {
    return (
      <LoginGate
        icon={Settings}
        title="관리자 설정"
        description="부서와 성도 명단, 비밀번호를 관리하려면 관리자 비밀번호를 입력해 주세요."
        placeholder="관리자 비밀번호"
        submitLabel="접속하기"
        value={password}
        onValueChange={setPassword}
        onSubmit={handleLogin}
        isLoading={isCheckingLogin}
        footnote="조회 전용 비밀번호로는 명단을 변경할 수 없습니다."
      />
    );
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        icon={ShieldCheck}
        tone="brand"
        title="설정 및 관리"
        description="기초 데이터(부서, 교구, 성도 명단)를 실시간으로 관리합니다."
      />

      {errorMessage && <Alert title="데이터베이스 접근 권한 오류">{errorMessage}</Alert>}

      <div className="grid items-start gap-4 lg:grid-cols-5 lg:gap-5">
        {/* 부서 관리 */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <FolderTree className="h-4 w-4 text-brand-600" />
              부서 및 교구
            </CardTitle>
            <CardDescription>보고서에 표시될 부서와 교구를 관리합니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {[
              { type: "sunday_school", label: "주일학교", icon: Building2 },
              { type: "parish", label: "교구", icon: Users },
            ].map((group) => {
              const list = departments.filter((d) => d.type === group.type);
              const Icon = group.icon;
              return (
                <div key={group.type}>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="flex items-center gap-1.5 text-[12px] font-bold tracking-wide text-muted">
                      <Icon className="h-3.5 w-3.5" />
                      {group.label}
                      <span className="tabular text-faint">{list.length}</span>
                    </p>
                    <Button size="sm" variant="outline" onClick={() => handleAddDepartment(group.type)}>
                      <Plus className="h-3.5 w-3.5" />
                      추가
                    </Button>
                  </div>
                  <div className="divide-y divide-line-soft rounded-xl border border-line-soft bg-canvas/40 px-1">
                    {list.length === 0 ? (
                      <p className="px-2.5 py-3 text-center text-xs text-muted">등록된 {group.label}이 없습니다.</p>
                    ) : (
                      list.map((dept) => (
                        <div key={dept.id} className="flex items-center justify-between gap-2 px-2 py-1.5">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-[13px] font-medium text-ink">{dept.name}</span>
                            <Badge tone="neutral" className="shrink-0">
                              {members.filter((m) => m.department_id === dept.id).length}명
                            </Badge>
                          </div>
                          <div className="flex shrink-0 items-center">
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`${dept.name} 이름 수정`}
                              className="h-8 w-8 text-faint hover:text-ink"
                              onClick={() => handleEditDepartment(dept.id, dept.name)}
                            >
                              <PenLine className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`${dept.name} 삭제`}
                              className="h-8 w-8 text-faint hover:bg-red-50 hover:text-red-600"
                              onClick={() => handleDeleteDepartment(dept.id, dept.name)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>

        {/* 성도 명단 관리 */}
        <Card className="lg:col-span-3">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Users className="h-4 w-4 text-brand-600" />
              성도 명단
            </CardTitle>
            <CardDescription>출결 체크에 사용할 성도 명단을 등록하고 정리합니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* 새 성도 추가 폼 */}
            <form
              onSubmit={handleAddMember}
              className="space-y-2.5 rounded-xl border border-line-soft bg-canvas/40 p-3"
            >
              <p className="text-[12.5px] font-bold text-ink-soft">새 성도 추가</p>
              <div className="grid grid-cols-2 gap-2">
                <Select
                  className="col-span-2"
                  required
                  value={newMemberDeptId}
                  onChange={(e) => setNewMemberDeptId(e.target.value)}
                  placeholder="부서 선택"
                  options={deptOptions}
                />
                {isNewMemberSundaySchool ? (
                  <>
                    <Input
                      placeholder={
                        isYoungAdultDept(departments.find((d) => d.id === newMemberDeptId)?.name)
                          ? "구분(셀)"
                          : "학년"
                      }
                      required
                      value={newMemberGrade}
                      onChange={(e) => setNewMemberGrade(e.target.value)}
                      className="h-10 text-[13px]"
                    />
                    <Input
                      placeholder={
                        isYoungAdultDept(departments.find((d) => d.id === newMemberDeptId)?.name)
                          ? "소그룹명"
                          : "반"
                      }
                      required
                      value={newMemberClassGroup}
                      onChange={(e) => setNewMemberClassGroup(e.target.value)}
                      className="h-10 text-[13px]"
                    />
                  </>
                ) : (
                  <Input
                    placeholder="구역"
                    required={!!newMemberDeptId}
                    value={newMemberArea}
                    onChange={(e) => setNewMemberArea(e.target.value)}
                    className="col-span-2 h-10 text-[13px]"
                  />
                )}
                <Input
                  placeholder="이름 입력"
                  required
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  className="col-span-2 h-10 text-[13px]"
                />
              </div>
              <Button type="submit" size="sm" className="w-full sm:w-auto">
                <Plus className="h-4 w-4" />
                명단에 추가
              </Button>
            </form>

            {/* 검색 및 리스트 */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-[9rem_6.5rem_1fr]">
              <Select
                value={searchDeptId}
                onChange={(e) => {
                  setSearchDeptId(e.target.value);
                  setSearchArea("all");
                }}
                options={[{ label: "전체 부서", value: "all" }, ...deptOptions]}
                aria-label="부서 필터"
                selectClassName="text-[13px]"
              />
              <Select
                value={searchArea}
                onChange={(e) => setSearchArea(e.target.value)}
                options={[
                  { label: "전체 구역", value: "all" },
                  ...uniqueAreas.map((area) => ({ label: `${area}구역`, value: area })),
                ]}
                aria-label="구역 필터"
                selectClassName="text-[13px]"
              />
              <div className="relative col-span-2 sm:col-span-1">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
                />
                <Input
                  placeholder="이름으로 검색"
                  className="h-11 pl-9 text-[13px]"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  aria-label="이름 검색"
                />
              </div>
            </div>

            <p className="text-2xs text-faint">
              표시 중 <span className="tabular font-semibold text-muted">{filteredMembers.length}</span>명 / 전체{" "}
              <span className="tabular font-semibold text-muted">{members.length}</span>명
            </p>

            <div className="scroll-soft max-h-[26rem] space-y-1.5 overflow-y-auto pr-1">
              {filteredMembers.map((member) => (
                <div
                  key={member.id}
                  className="rounded-xl border border-line-soft bg-white px-3 py-2 transition hover:border-line-strong"
                >
                  {editingMemberId === member.id ? (
                    <div className="space-y-2 py-0.5">
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_5rem_6rem]">
                        <Select
                          className="col-span-2 sm:col-span-1"
                          value={editMemberDeptId}
                          onChange={(e) => setEditMemberDeptId(e.target.value)}
                          options={deptOptions}
                          aria-label="부서"
                          selectClassName="text-[13px]"
                        />
                        {isEditMemberSundaySchool ? (
                          <>
                            <Input
                              placeholder={
                                isYoungAdultDept(departments.find((d) => d.id === editMemberDeptId)?.name)
                                  ? "구분(셀)"
                                  : "학년"
                              }
                              value={editMemberGrade}
                              onChange={(e) => setEditMemberGrade(e.target.value)}
                              className="h-10 text-[13px]"
                            />
                            <Input
                              placeholder={
                                isYoungAdultDept(departments.find((d) => d.id === editMemberDeptId)?.name)
                                  ? "소그룹명"
                                  : "반"
                              }
                              value={editMemberClassGroup}
                              onChange={(e) => setEditMemberClassGroup(e.target.value)}
                              className="h-10 text-[13px]"
                            />
                          </>
                        ) : (
                          <Input
                            placeholder="구역"
                            value={editMemberArea}
                            onChange={(e) => setEditMemberArea(e.target.value)}
                            className="col-span-2 h-10 text-[13px] sm:col-span-2"
                          />
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Input
                          placeholder="이름 입력"
                          value={editMemberName}
                          onChange={(e) => setEditMemberName(e.target.value)}
                          className="h-10 flex-1 text-[13px]"
                        />
                        <Button size="sm" onClick={() => handleUpdateMember(member.id)}>
                          저장
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setEditingMemberId(null)}>
                          취소
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-canvas text-faint ring-1 ring-inset ring-line">
                          <UserRound className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-ink">{member.name}</p>
                          <p className="mt-0.5 truncate text-2xs text-muted">
                            {(() => {
                              const dept = departments.find((d) => d.id === member.department_id);
                              if (!dept) return "알수없음";
                              if (dept.type === "sunday_school") {
                                if (isYoungAdultDept(dept.name)) {
                                  return `${dept.name} / ${extractMemberGroup(member)}`;
                                }
                                return `${dept.name} / ${member.grade}학년 ${member.classGroup}반`;
                              }
                              return `${dept.name} / ${formatGroupLabel(member.area, dept.name)}`;
                            })()}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`${member.name} 수정`}
                          className="h-8 w-8 text-faint hover:text-ink"
                          onClick={() => startEditMember(member)}
                        >
                          <PenLine className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`${member.name} 삭제`}
                          className="h-8 w-8 text-faint hover:bg-red-50 hover:text-red-600"
                          onClick={() => handleDeleteMember(member.id, member.name)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              ))}

              {filteredMembers.length === 0 && (
                <div className="rounded-xl border border-dashed border-line-strong/70 px-4 py-8 text-center text-[13px] text-muted">
                  검색 결과가 없습니다.
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-brand-600" />
            시스템 비밀번호
          </CardTitle>
          <CardDescription>관리자 화면과 조회 화면에 접속할 때 쓰는 비밀번호입니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="관리자 접속 비밀번호" hint="관리자 페이지에 접속할 때 사용합니다.">
              <div className="relative">
                <Input
                  type={showAdminPass ? "text" : "password"}
                  autoComplete="off"
                  value={adminPassSetting}
                  onChange={(e) => setAdminPassSetting(e.target.value)}
                  placeholder="관리자 비밀번호"
                  className="pr-11"
                />
                <button
                  type="button"
                  aria-label={showAdminPass ? "비밀번호 가리기" : "비밀번호 보기"}
                  onClick={() => setShowAdminPass((value) => !value)}
                  className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-faint transition hover:bg-canvas hover:text-ink"
                >
                  {showAdminPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <Field label="조회 전용 비밀번호" hint="대시보드와 전체 보고서 조회에 사용합니다.">
              <div className="relative">
                <Input
                  type={showViewerPass ? "text" : "password"}
                  autoComplete="off"
                  value={viewerPassSetting}
                  onChange={(e) => setViewerPassSetting(e.target.value)}
                  placeholder="조회 전용 비밀번호"
                  className="pr-11"
                />
                <button
                  type="button"
                  aria-label={showViewerPass ? "비밀번호 가리기" : "비밀번호 보기"}
                  onClick={() => setShowViewerPass((value) => !value)}
                  className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-faint transition hover:bg-canvas hover:text-ink"
                >
                  {showViewerPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={handleUpdatePasswords} disabled={isSavingPass} className="w-full sm:w-auto">
              {isSavingPass ? (
                <>
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                  저장 중...
                </>
              ) : (
                "비밀번호 저장"
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
