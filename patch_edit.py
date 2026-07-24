import re

with open("src/app/report/edit/page.tsx", "r") as f:
    content = f.read()

# Modify handleVerifyPassword
verify_str = """
    try {
      const table = type === "sunday-school" ? "sunday_school_reports" : "parish_reports";
      
      const docRef = doc(db, table, id);
"""
new_verify = """
    try {
      const table = type === "sunday-school" ? "sunday_school_reports" : 
                    type === "parish" ? "parish_reports" : 
                    "small_group_reports";
      
      const docRef = doc(db, table, id);
"""
content = content.replace(verify_str, new_verify)

# Modify handleDelete
delete_str = """
    try {
      const table = type === "sunday-school" ? "sunday_school_reports" : "parish_reports";
      
      if (type === "parish") {
        // Delete related attendance_records
        const attQuery = query(collection(db, "attendance_records"), where("report_id", "==", id));
        const attSnapshot = await getDocs(attQuery);
        await Promise.all(attSnapshot.docs.map(d => deleteDoc(doc(db, "attendance_records", d.id))));

        // Delete related visitation_schedules
        const schQuery = query(collection(db, "visitation_schedules"), where("report_id", "==", id));
        const schSnapshot = await getDocs(schQuery);
        await Promise.all(schSnapshot.docs.map(d => deleteDoc(doc(db, "visitation_schedules", d.id))));
      }

      await deleteDoc(doc(db, table, id));
"""
new_delete = """
    try {
      const table = type === "sunday-school" ? "sunday_school_reports" : 
                    type === "parish" ? "parish_reports" : 
                    "small_group_reports";
      
      if (type === "parish" || type === "small-group") {
        // Delete related attendance_records
        const attQuery = query(collection(db, "attendance_records"), where("report_id", "==", id));
        const attSnapshot = await getDocs(attQuery);
        await Promise.all(attSnapshot.docs.map(d => deleteDoc(doc(db, "attendance_records", d.id))));
        
        if (type === "parish") {
          // Delete related visitation_schedules
          const schQuery = query(collection(db, "visitation_schedules"), where("report_id", "==", id));
          const schSnapshot = await getDocs(schQuery);
          await Promise.all(schSnapshot.docs.map(d => deleteDoc(doc(db, "visitation_schedules", d.id))));
        }
      }

      await deleteDoc(doc(db, table, id));
"""
content = content.replace(delete_str, new_delete)

with open("src/app/report/edit/page.tsx", "w") as f:
    f.write(content)

