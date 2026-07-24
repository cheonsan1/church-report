import re

with open("src/app/dashboard/page.tsx", "r") as f:
    content = f.read()

# 1. Add state for totalSgAttendance
state_str = """const [totalParishAttendance, setTotalParishAttendance] = useState(0);"""
new_state_str = state_str + """
  const [totalSgAttendance, setTotalSgAttendance] = useState(0);"""
content = content.replace(state_str, new_state_str)

# 2. Add fetch logic for totalSgAttendance
fetch_str = """      // 3. 교구 출석 (총합계산용)
      const attQuery = query(collection(db, "attendance_records"), where("status", "==", "present"));
      const attSnapshot = await getDocs(attQuery);
      setTotalParishAttendance(attSnapshot.size);"""
new_fetch_str = fetch_str + """

      // 3.5 소그룹 출석
      const sgAttQuery = query(collection(db, "small_group_attendance_records"), where("status", "==", "present"));
      const sgAttSnapshot = await getDocs(sgAttQuery);
      setTotalSgAttendance(sgAttSnapshot.size);"""
content = content.replace(fetch_str, new_fetch_str)

# 3. Modify Grid layout and cards
cards_str = """      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">총 출석 (주일학교+교구)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSsAttendance + totalParishAttendance}명</div>
            <p className="text-xs text-slate-500">전체 누적 출석</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">주일학교 출석</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSsAttendance}명</div>
            <p className="text-xs text-slate-500">제출된 보고서 {ssReports.length}건 합산</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">새가족 등록</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalNewcomers}명</div>
            <p className="text-xs text-slate-500">주일학교 기준</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">교구 심방 예정</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{schedules.length}건</div>
            <p className="text-xs text-slate-500">제출된 전체 일정</p>
          </CardContent>
        </Card>
      </div>"""

new_cards_str = """      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">총 출석</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSsAttendance + totalParishAttendance + totalSgAttendance}명</div>
            <p className="text-xs text-slate-500">모든 사역 누적</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">주일학교</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSsAttendance}명</div>
            <p className="text-xs text-slate-500">보고서 {ssReports.length}건</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">교구 출석</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalParishAttendance}명</div>
            <p className="text-xs text-slate-500">제출된 보고서 합산</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">소그룹 모임</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalSgAttendance}명</div>
            <p className="text-xs text-slate-500">제출된 보고서 합산</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">새가족</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalNewcomers}명</div>
            <p className="text-xs text-slate-500">주일학교 기준</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">심방 예정</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{schedules.length}건</div>
            <p className="text-xs text-slate-500">전체 일정</p>
          </CardContent>
        </Card>
      </div>"""

content = content.replace(cards_str, new_cards_str)

with open("src/app/dashboard/page.tsx", "w") as f:
    f.write(content)

