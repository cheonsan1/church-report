import re

with open("src/app/page.tsx", "r") as f:
    content = f.read()

# Add small group query
new_query = """
        const parishRef = collection(db, "parish_reports");
        const parishQuery = query(parishRef, where("created_at", ">=", dateTimestamp), orderBy("created_at", "desc"));
        const parishSnapshot = await getDocs(parishQuery);

        const sgRef = collection(db, "small_group_reports");
        const sgQuery = query(sgRef, where("created_at", ">=", dateTimestamp), orderBy("created_at", "desc"));
        const sgSnapshot = await getDocs(sgQuery);
"""
content = content.replace('        const parishRef = collection(db, "parish_reports");\n        const parishQuery = query(parishRef, where("created_at", ">=", dateTimestamp), orderBy("created_at", "desc"));\n        const parishSnapshot = await getDocs(parishQuery);', new_query)

# Map small group data
new_map = """
        const parishData = parishSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            name: `${data.department_name || '알 수 없음'} ${data.area || ''}구역`.trim(),
            type: 'parish',
            time: data.created_at?.toDate().toISOString() || new Date().toISOString()
          };
        });

        const sgData = sgSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            name: `${data.department_name || '알 수 없음'} ${data.area || ''}구역 (소그룹)`.trim(),
            type: 'small-group',
            time: data.created_at?.toDate().toISOString() || new Date().toISOString()
          };
        });

        const combined = [...ssData, ...parishData, ...sgData].sort((a, b) => 
"""
content = content.replace("""        const parishData = parishSnapshot.docs.map(doc => {
          const data = doc.data();
          return {
            id: doc.id,
            name: `${data.department_name || '알 수 없음'} ${data.area || ''}구역`.trim(),
            type: 'parish',
            time: data.created_at?.toDate().toISOString() || new Date().toISOString()
          };
        });

        const combined = [...ssData, ...parishData].sort((a, b) => """, new_map)

# Add button to the UI
new_buttons = """
          <Link href="/report/sunday-school" className="block w-full">
            <Button size="lg" className="w-full h-16 text-lg justify-start px-6">
              <UsersRound className="mr-4 h-6 w-6" />
              주일학교 보고서 작성
            </Button>
          </Link>
          
          <Link href="/report/parish" className="block w-full">
            <Button size="lg" variant="outline" className="w-full h-16 text-lg justify-start px-6 border-primary text-primary hover:bg-primary/5">
              <Users className="mr-4 h-6 w-6" />
              교구 보고서 작성
            </Button>
          </Link>

          <Link href="/report/small-group" className="block w-full">
            <Button size="lg" variant="outline" className="w-full h-16 text-lg justify-start px-6 border-amber-500 text-amber-600 hover:bg-amber-50">
              <Users className="mr-4 h-6 w-6" />
              소그룹 보고서 작성
            </Button>
          </Link>
"""
content = content.replace("""          <Link href="/report/sunday-school" className="block w-full">
            <Button size="lg" className="w-full h-16 text-lg justify-start px-6">
              <UsersRound className="mr-4 h-6 w-6" />
              주일학교 보고서 작성
            </Button>
          </Link>
          
          <Link href="/report/parish" className="block w-full">
            <Button size="lg" variant="outline" className="w-full h-16 text-lg justify-start px-6 border-primary text-primary hover:bg-primary/5">
              <Users className="mr-4 h-6 w-6" />
              교구 보고서 작성
            </Button>
          </Link>""", new_buttons)

# Fix the pill color logic
pill_logic = """
                        <span className={`text-xs font-medium px-2 py-1 rounded-full mr-3 ${
                          sub.type === 'sunday-school' ? 'bg-blue-100 text-blue-700' : 
                          sub.type === 'parish' ? 'bg-green-100 text-green-700' :
                          'bg-amber-100 text-amber-700'
                        }`}>
                          {sub.type === 'sunday-school' ? '주일학교' : 
                           sub.type === 'parish' ? '교구' : '소그룹'}
                        </span>
"""
content = content.replace("""                        <span className={`text-xs font-medium px-2 py-1 rounded-full mr-3 ${
                          sub.type === 'sunday-school' ? 'bg-blue-100 text-blue-700' : 'bg-green-100 text-green-700'
                        }`}>
                          {sub.type === 'sunday-school' ? '주일학교' : '교구'}
                        </span>""", pill_logic)

with open("src/app/page.tsx", "w") as f:
    f.write(content)

