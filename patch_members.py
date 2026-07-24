import re

files_to_patch = ["src/app/report/parish/page.tsx", "src/app/report/small-group/page.tsx"]

for filepath in files_to_patch:
    with open(filepath, "r") as f:
        content = f.read()
        
    old_fetch = """      const q = query(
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
      }"""
      
    new_fetch = """      try {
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
        alert("데이터베이스 색인(Index)이 필요합니다. 브라우저 개발자 도구(F12)의 Console 탭에서 빨간색 에러 메시지 안의 URL을 클릭해 색인을 생성해주세요!\\n\\n에러 내용: " + error.message);
      }"""
      
    content = content.replace(old_fetch, new_fetch)
    
    # Also fix the area mapping bug where it says "1구역 구역"
    old_area = """options={areas.map(a => ({ label: `${a} 구역`, value: a }))}"""
    new_area = """options={areas.map(a => ({ label: a.includes('구역') ? a : `${a} 구역`, value: a }))}"""
    content = content.replace(old_area, new_area)
    
    with open(filepath, "w") as f:
        f.write(content)

