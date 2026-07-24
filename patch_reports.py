import re

with open("src/app/dashboard/reports/page.tsx", "r") as f:
    content = f.read()

# Add SmallGroupReport type
type_str = """
type ParishReport = {
"""
new_type = """
type SmallGroupReport = {
  id: string;
  report_date: string;
  author: string;
  area: string;
  department_name: string;
  created_at: string;
  meeting_attendees: number;
  ministry_report: string;
  attendance_records: {
    status: string;
    notes: string;
    member_name: string;
  }[];
};

type ParishReport = {
"""
content = content.replace(type_str, new_type)

# Add state for SmallGroupReport
state_str = """
  const [activeTab, setActiveTab] = useState<"sunday" | "parish">("sunday");
  const [ssReports, setSsReports] = useState<SundaySchoolReport[]>([]);
  const [parishReports, setParishReports] = useState<ParishReport[]>([]);
"""
new_state = """
  const [activeTab, setActiveTab] = useState<"sunday" | "parish" | "small-group">("sunday");
  const [ssReports, setSsReports] = useState<SundaySchoolReport[]>([]);
  const [parishReports, setParishReports] = useState<ParishReport[]>([]);
  const [sgReports, setSgReports] = useState<SmallGroupReport[]>([]);
"""
content = content.replace(state_str, new_state)

# Fetch small group reports
fetch_str = """
      // 교구
      const parishQuery = query(collection(db, "parish_reports"), orderBy("created_at", "desc"));
"""
new_fetch = """
      // 소그룹
      const sgQuery = query(collection(db, "small_group_reports"), orderBy("created_at", "desc"));
      const sgSnapshot = await getDocs(sgQuery);
      if (!sgSnapshot.empty) {
        const sgData = await Promise.all(sgSnapshot.docs.map(async docSnapshot => {
          const d = docSnapshot.data();
          const reportId = docSnapshot.id;

          const attQuery = query(collection(db, "attendance_records"), where("report_id", "==", reportId));
          const attSnapshot = await getDocs(attQuery);
          const attendances = attSnapshot.docs.map(a => a.data());

          return { 
            id: reportId, 
            ...d, 
            created_at: d.created_at?.toDate().toISOString(),
            attendance_records: attendances,
          } as unknown as SmallGroupReport;
        }));
        setSgReports(sgData);
      }

      // 교구
      const parishQuery = query(collection(db, "parish_reports"), orderBy("created_at", "desc"));
"""
content = content.replace(fetch_str, new_fetch)

# Add tabs
tabs_str = """
        <Button 
          variant={activeTab === "parish" ? "default" : "outline"} 
          onClick={() => setActiveTab("parish")}
        >
          교구 보고서
        </Button>
      </div>
"""
new_tabs = """
        <Button 
          variant={activeTab === "parish" ? "default" : "outline"} 
          onClick={() => setActiveTab("parish")}
        >
          교구 보고서
        </Button>
        <Button 
          variant={activeTab === "small-group" ? "default" : "outline"} 
          onClick={() => setActiveTab("small-group")}
        >
          소그룹 보고서
        </Button>
      </div>
"""
content = content.replace(tabs_str, new_tabs)

# Add render logic for small group
render_str = """
          {parishReports.length === 0 && <div className="text-center py-10 text-slate-500">제출된 교구 보고서가 없습니다.</div>}
        </div>
      )}
    </div>
"""
new_render = """
          {parishReports.length === 0 && <div className="text-center py-10 text-slate-500">제출된 교구 보고서가 없습니다.</div>}
        </div>
      )}

      {!isLoading && activeTab === "small-group" && (
        <div className="space-y-4">
          {sgReports.map(report => (
            <Card key={report.id} className="overflow-hidden border-amber-100">
              <CardHeader className="bg-amber-50/50 pb-4 border-b border-amber-100">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg text-amber-800">{report.department_name} - {report.area}구역</CardTitle>
                  <span className="text-sm text-slate-500 font-medium">{report.report_date}</span>
                </div>
                <div className="text-sm text-slate-600 mt-1">작성자: {report.author}</div>
              </CardHeader>
              <CardContent className="pt-6">
                <div className="grid md:grid-cols-2 gap-6">
                  {/* 출결 및 인원 */}
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-semibold flex items-center text-slate-700 mb-2">
                        <Users className="w-4 h-4 mr-1 text-amber-500" /> 모임 인원
                      </h4>
                      <ul className="text-sm space-y-1 text-slate-600 bg-slate-50 p-3 rounded-md border border-slate-100">
                        <li><span className="font-medium">총 출석:</span> {report.meeting_attendees || 0}명</li>
                      </ul>
                    </div>
                    <div>
                      <h4 className="font-semibold flex items-center text-slate-700 mb-2">
                        <User className="w-4 h-4 mr-1 text-blue-500" /> 성도 출결 내역
                      </h4>
                      <div className="bg-slate-50 rounded-md border border-slate-100 divide-y divide-slate-100">
                        {report.attendance_records && report.attendance_records.length > 0 ? (
                          report.attendance_records.map((att, idx) => (
                            <div key={idx} className="p-3 text-sm flex items-start gap-2">
                              {att.status === 'present' ? (
                                <CheckCircle className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                              ) : (
                                <XCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                              )}
                              <div>
                                <span className="font-medium mr-2">{att.member_name}</span>
                                {att.notes && <span className="text-slate-500">({att.notes})</span>}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="p-4 text-sm text-slate-500 text-center">기록된 출결이 없습니다.</div>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  {/* 보고 사항 */}
                  <div>
                    <h4 className="font-semibold flex items-center text-slate-700 mb-2">
                      <MessageSquare className="w-4 h-4 mr-1 text-purple-500" /> 보고 사항 (심방 요청 및 기도제목)
                    </h4>
                    <div className="text-sm text-slate-700 bg-slate-50 p-4 rounded-md border border-slate-100 whitespace-pre-wrap min-h-[150px]">
                      {report.ministry_report || "내용 없음"}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {sgReports.length === 0 && <div className="text-center py-10 text-slate-500">제출된 소그룹 보고서가 없습니다.</div>}
        </div>
      )}
    </div>
"""
content = content.replace(render_str, new_render)

with open("src/app/dashboard/reports/page.tsx", "w") as f:
    f.write(content)

