"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { collection, deleteDoc, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { ArrowLeft, FileText, LoaderCircle, Lock, PenLine, Trash2, UserRound } from "lucide-react";
import { db } from "@/lib/firebase";
import { getErrorMessage } from "@/lib/utils";
import { REPORT_META, type ReportType } from "@/lib/reportMeta";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Badge } from "@/components/ui/Badge";

type ReportDocument = {
  author?: string;
  report_date?: string;
  password?: string;
  created_at?: { toDate?: () => Date } | string;
};

const TABLES: Record<ReportType, string> = {
  "sunday-school": "sunday_school_reports",
  parish: "parish_reports",
  "small-group": "small_group_reports",
};

function toReportType(value: string | null): ReportType | null {
  return value && value in TABLES ? (value as ReportType) : null;
}

function formatCreatedAt(createdAt: ReportDocument["created_at"]): string {
  if (!createdAt) return "-";
  const date = typeof createdAt === "string" ? new Date(createdAt) : createdAt.toDate?.();
  return date && !Number.isNaN(date.getTime()) ? date.toLocaleDateString("ko-KR") : "-";
}

function EditReportContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const type = toReportType(searchParams?.get("type") ?? null);
  const id = searchParams?.get("id") ?? null;

  const [password, setPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [reportData, setReportData] = useState<ReportDocument | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!type || !id) {
      alert("잘못된 접근입니다.");
      router.push("/");
    }
  }, [type, id, router]);

  const handleVerifyPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || !id || !type) return;

    setIsLoading(true);
    try {
      const table = TABLES[type];

      const docRef = doc(db, table, id);
      const docSnap = await getDoc(docRef);

      if (!docSnap.exists()) {
        alert("보고서를 찾을 수 없거나 데이터베이스 오류가 발생했습니다.");
      } else {
        const data = docSnap.data() as ReportDocument;
        if (data.password === password) {
          setIsAuthenticated(true);
          setReportData(data);
        } else {
          alert("비밀번호가 일치하지 않습니다.");
        }
      }
    } catch (err) {
      console.error(err);
      alert("오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!id || !type) return;
    if (!confirm("정말로 이 보고서를 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.")) {
      return;
    }

    setIsDeleting(true);
    try {
      const table = TABLES[type];

      if (type === "small-group") {
        // Delete related small_group_attendance_records
        const attQuery = query(collection(db, "small_group_attendance_records"), where("report_id", "==", id));
        const attSnapshot = await getDocs(attQuery);
        await Promise.all(attSnapshot.docs.map((d) => deleteDoc(doc(db, "small_group_attendance_records", d.id))));
      } else if (type === "parish") {
        // Delete related attendance_records
        const attQuery = query(collection(db, "attendance_records"), where("report_id", "==", id));
        const attSnapshot = await getDocs(attQuery);
        await Promise.all(attSnapshot.docs.map((d) => deleteDoc(doc(db, "attendance_records", d.id))));

        // Delete related visitation_schedules
        const schQuery = query(collection(db, "visitation_schedules"), where("report_id", "==", id));
        const schSnapshot = await getDocs(schQuery);
        await Promise.all(schSnapshot.docs.map((d) => deleteDoc(doc(db, "visitation_schedules", d.id))));
      }

      await deleteDoc(doc(db, table, id));

      alert("성공적으로 삭제되었습니다.");
      router.push("/");
    } catch (err: unknown) {
      console.error(err);
      alert("삭제 중 오류가 발생했습니다: " + getErrorMessage(err));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEdit = () => {
    alert(
      "현재 버전에서는 보고서 구조가 복잡하여 직접 수정 기능이 준비 중입니다.\n보고서를 삭제하신 후 다시 작성해 주시면 감사하겠습니다."
    );
  };

  if (!type || !id) return null;

  const meta = REPORT_META[type];
  const Icon = meta.icon;

  return (
    <div className="mx-auto max-w-xl">
      <button
        type="button"
        onClick={() => router.push("/")}
        className="mb-3 inline-flex items-center gap-1.5 rounded-lg text-[13px] font-semibold text-muted outline-none transition hover:text-ink focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2"
      >
        <ArrowLeft className="h-4 w-4" />
        홈으로
      </button>

      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
          <Icon className="h-5 w-5" strokeWidth={2} />
        </span>
        <div>
          <h1 className="text-[21px] font-bold tracking-tight text-ink sm:text-[24px]">보고서 관리</h1>
          <p className="mt-0.5 text-[13px] text-muted">
            {meta.label} 보고서를 확인하고 정리할 수 있습니다.
          </p>
        </div>
      </div>

      {!isAuthenticated ? (
        <Card className="animate-rise">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-brand-600" />
              비밀번호 확인
            </CardTitle>
            <CardDescription>보고서를 작성할 때 설정한 비밀번호를 입력해 주세요.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleVerifyPassword} className="space-y-4">
              <Field label="비밀번호" required>
                <Input
                  type="password"
                  autoComplete="current-password"
                  placeholder="비밀번호 입력"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </Field>
              <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
                {isLoading ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    확인 중...
                  </>
                ) : (
                  "확인"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : (
        <Card className="animate-rise">
          <CardHeader>
            <div className="flex items-center justify-between gap-3">
              <CardTitle>보고서 정보</CardTitle>
              <Badge tone={meta.badge}>{meta.label}</Badge>
            </div>
            <CardDescription>삭제한 보고서는 되돌릴 수 없습니다.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <dl className="divide-y divide-line-soft rounded-xl border border-line-soft bg-canvas/50 px-4">
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="flex items-center gap-2 text-[12.5px] font-medium text-muted">
                  <UserRound className="h-3.5 w-3.5" /> 작성자
                </dt>
                <dd className="text-[13.5px] font-semibold text-ink">{reportData?.author || "-"}</dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3">
                <dt className="flex items-center gap-2 text-[12.5px] font-medium text-muted">
                  <FileText className="h-3.5 w-3.5" /> 작성일
                </dt>
                <dd className="text-[13.5px] font-semibold text-ink">
                  {formatCreatedAt(reportData?.created_at)}
                </dd>
              </div>
              {reportData?.report_date && (
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="flex items-center gap-2 text-[12.5px] font-medium text-muted">
                    <FileText className="h-3.5 w-3.5" /> 보고 기준일
                  </dt>
                  <dd className="text-[13.5px] font-semibold text-ink">{reportData.report_date}</dd>
                </div>
              )}
            </dl>

            <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
              <Button variant="outline" className="flex-1" onClick={handleEdit}>
                <PenLine className="h-4 w-4" />
                수정하기
              </Button>
              <Button variant="danger" className="flex-1" onClick={handleDelete} disabled={isDeleting}>
                {isDeleting ? (
                  <>
                    <LoaderCircle className="h-4 w-4 animate-spin" />
                    삭제 중...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-4 w-4" />
                    삭제하기
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function EditReportPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center gap-2 py-20 text-[13px] text-muted">
          <LoaderCircle className="h-4 w-4 animate-spin" />
          로딩 중...
        </div>
      }
    >
      <EditReportContent />
    </Suspense>
  );
}
