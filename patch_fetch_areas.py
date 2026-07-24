import re

files_to_patch = ["src/app/report/parish/page.tsx", "src/app/report/small-group/page.tsx"]

for filepath in files_to_patch:
    with open(filepath, "r") as f:
        content = f.read()
        
    old_fetch_areas = """    async function fetchAreas() {
      if (!selectedDept) {
        setAreas([]);
        return;
      }
      const q = query(collection(db, "members"), where("department_id", "==", selectedDept));
      const snapshot = await getDocs(q);
      
      if (!snapshot.empty) {
        const uniqueAreas = Array.from(new Set(snapshot.docs.map(doc => doc.data().area))).sort();
        setAreas(uniqueAreas);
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
    
    content = content.replace(old_fetch_areas, new_fetch_areas)
    
    with open(filepath, "w") as f:
        f.write(content)

