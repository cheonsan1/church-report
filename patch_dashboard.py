import re

with open("src/app/dashboard/page.tsx", "r") as f:
    content = f.read()

# Add SmallGroupReport type
type_str = """type ParishReport = {
  id: string;
  report_date: string;
  author: string;
  area: string;
  department_name: string;
};"""

new_type_str = type_str + """

type SmallGroupReport = {
  id: string;
  report_date: string;
  author: string;
  area: string;
  department_name: string;
  meeting_count: number;
  ministry_report: string;
};"""

content = content.replace(type_str, new_type_str)

# Add state
state_str = """const [parishReports, setParishReports] = useState<ParishReport[]>([]);"""
new_state_str = state_str + """
  const [sgReports, setSgReports] = useState<SmallGroupReport[]>([]);"""

content = content.replace(state_str, new_state_str)

# Add fetch logic
fetch_str = """// 2. 교구 보고서
      const parishQuery = query(collection(db, "parish_reports"), orderBy("created_at", "desc"));
      const parishSnapshot = await getDocs(parishQuery);
      
      const parishData = parishSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ParishReport));
      setParishReports(parishData);"""

new_fetch_str = fetch_str + """

      // 2.5 소그룹 보고서
      const sgQuery = query(collection(db, "small_group_reports"), orderBy("created_at", "desc"));
      const sgSnapshot = await getDocs(sgQuery);
      
      const sgData = sgSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SmallGroupReport));
      setSgReports(sgData);"""

content = content.replace(fetch_str, new_fetch_str)

# Add render logic
render_str = """{/* 교구 보고서 표시 */}
              {parishReports.map(report => (
                <div key={report.id} className="p-4 border border-green-100 bg-green-50/30 rounded-md">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold text-green-700">{report.department_name} - {report.area}구역</div>
                    <div className="text-sm text-slate-500">{report.report_date} / 작성: {report.author}</div>
                  </div>
                  <div className="text-xs text-slate-600">
                    * 상세 출결 및 심방 일정은 취합되었습니다.
                  </div>
                </div>
              ))}"""

new_render_str = render_str + """

              {/* 소그룹 보고서 표시 */}
              {sgReports.map(report => (
                <div key={report.id} className="p-4 border border-orange-100 bg-orange-50/30 rounded-md">
                  <div className="flex items-center justify-between mb-2">
                    <div className="font-semibold text-orange-700">{report.department_name} - {report.area}구역 (소그룹)</div>
                    <div className="text-sm text-slate-500">{report.report_date} / 작성: {report.author}</div>
                  </div>
                  <div className="text-sm text-slate-700 mb-2">
                    모임 인원 {report.meeting_count}명
                  </div>
                  <div className="text-xs text-slate-600 bg-white p-2 rounded border border-slate-100 whitespace-pre-wrap">
                    {report.ministry_report}
                  </div>
                </div>
              ))}"""

content = content.replace(render_str, new_render_str)

# Empty state
empty_str = """{ssReports.length === 0 && parishReports.length === 0 && ("""
new_empty_str = """{ssReports.length === 0 && parishReports.length === 0 && sgReports.length === 0 && ("""

content = content.replace(empty_str, new_empty_str)

with open("src/app/dashboard/page.tsx", "w") as f:
    f.write(content)

