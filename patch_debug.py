import re

filepath = "src/app/report/small-group/page.tsx"

with open(filepath, "r") as f:
    content = f.read()
    
old_fetch_areas = """    async function fetchAreas() {
      if (!selectedDept) {
        setAreas([]);
        return;
      }
      try {
        const q = query(collection(db, "members"), where("department_id", "==", selectedDept));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          const uniqueAreas = Array.from(new Set(snapshot.docs.map(doc => doc.data().area))).sort();
          setAreas(uniqueAreas);
        } else {
          setAreas([]);
        }
      } catch (error: any) {
        console.error("fetchAreas error:", error);
        alert("구역을 불러오는 중 에러가 발생했습니다: " + error.message);
      }
    }"""
    
new_fetch_areas = """    async function fetchAreas() {
      if (!selectedDept) {
        setAreas([]);
        return;
      }
      try {
        const q = query(collection(db, "members"), where("department_id", "==", selectedDept));
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          const uniqueAreas = Array.from(new Set(snapshot.docs.map(doc => doc.data().area || "알수없음"))).sort();
          alert(`디버그: ${uniqueAreas.length}개의 구역을 찾았습니다. (${uniqueAreas.join(', ')})`);
          setAreas(uniqueAreas);
        } else {
          alert(`디버그: 선택한 교구(${selectedDept})에 등록된 구역이 하나도 없습니다! snapshot이 비어있습니다.`);
          setAreas([]);
        }
      } catch (error: any) {
        console.error("fetchAreas error:", error);
        alert("구역을 불러오는 중 에러가 발생했습니다: " + error.message);
      }
    }"""
    
content = content.replace(old_fetch_areas, new_fetch_areas)

with open(filepath, "w") as f:
    f.write(content)

