import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  if (typeof error === "string" && error) return error;
  return "알 수 없는 오류";
}

export function getErrorCode(error: unknown): string | undefined {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    return typeof code === "string" ? code : undefined;
  }
  return undefined;
}

export function formatShortDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${date.getMonth() + 1}/${date.getDate()} ${hours}:${minutes}`;
}

export function formatKoreanToday(date: Date): string {
  const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일 ${weekdays[date.getDay()]}요일`;
}

const GROUP_UNIT_WORDS = ["구역", "셀", "목장", "소그룹", "순", "팀", "그룹", "반"];

export function isYoungAdultDept(name?: string): boolean {
  return /청년|3040|신혼/.test(name || "");
}

export function isSmallGroupTargetDept(dept: { name?: string; type?: string }): boolean {
  return (
    dept.type === "parish" ||
    dept.type === "small_group" ||
    isYoungAdultDept(dept.name)
  );
}

export function extractMemberGroup(data: {
  area?: string;
  grade?: string;
  classGroup?: string;
}): string {
  const area = (data.area || "").trim();
  if (area) return area;

  const grade = (data.grade || "").trim();
  const classGroup = (data.classGroup || "").trim();

  if (grade && classGroup) {
    if (grade === classGroup) return classGroup;
    if (GROUP_UNIT_WORDS.includes(grade)) {
      return classGroup.endsWith(grade) ? classGroup : `${classGroup}${grade}`;
    }
    if (GROUP_UNIT_WORDS.includes(classGroup)) {
      return grade.endsWith(classGroup) ? grade : `${grade}${classGroup}`;
    }
    return `${grade} ${classGroup}`;
  }

  if (classGroup) return classGroup;
  if (grade) return grade;
  return "알수없음";
}

export function formatGroupLabel(area?: string, deptName?: string): string {
  const raw = (area || "").trim();
  if (!raw) return "";
  if (deptName && raw === deptName.trim()) {
    return raw;
  }
  if (
    isYoungAdultDept(raw) ||
    /(구역|셀|목장|소그룹|순|팀|그룹|반|부|미분류|알수없음|전체)$/.test(raw)
  ) {
    return raw;
  }
  if (isYoungAdultDept(deptName) && !/^\d+(-\d+)?$/.test(raw)) {
    return raw;
  }
  return `${raw}구역`;
}

export function formatDeptAndGroup(
  deptName?: string,
  area?: string,
  separator = " - "
): string {
  const dept = (deptName || "알 수 없음").trim();
  const rawArea = (area || "").trim();
  if (!rawArea || rawArea === dept) {
    return dept;
  }
  return `${dept}${separator}${formatGroupLabel(rawArea, dept)}`;
}
