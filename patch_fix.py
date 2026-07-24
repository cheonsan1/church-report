import re

files_to_patch = ["src/app/report/parish/page.tsx", "src/app/report/small-group/page.tsx"]

for filepath in files_to_patch:
    with open(filepath, "r") as f:
        content = f.read()
        
    old_str = """options={areas.map(a => ({ label: a.includes('구역') ? a : `${a} 구역`, value: a }))}"""
    new_str = """options={areas.map(a => {
                    const areaStr = String(a);
                    return { label: areaStr.includes('구역') ? areaStr : `${areaStr} 구역`, value: areaStr };
                  })}"""
    
    # Also remove the debug alerts
    old_fetch = """        if (!snapshot.empty) {
          const uniqueAreas = Array.from(new Set(snapshot.docs.map(doc => doc.data().area || "알수없음"))).sort();
          alert(`디버그: ${uniqueAreas.length}개의 구역을 찾았습니다. (${uniqueAreas.join(', ')})`);
          setAreas(uniqueAreas);
        } else {
          alert(`디버그: 선택한 교구(${selectedDept})에 등록된 구역이 하나도 없습니다! snapshot이 비어있습니다.`);
          setAreas([]);
        }"""
        
    new_fetch = """        if (!snapshot.empty) {
          const uniqueAreas = Array.from(new Set(snapshot.docs.map(doc => doc.data().area || "알수없음"))).sort();
          setAreas(uniqueAreas);
        } else {
          setAreas([]);
        }"""
        
    content = content.replace(old_str, new_str)
    content = content.replace(old_fetch, new_fetch)
    
    with open(filepath, "w") as f:
        f.write(content)

