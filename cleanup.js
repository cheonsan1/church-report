import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, deleteDoc, doc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCDkqPgQhsZje_b5l66n8JuEJldj_vBWz0",
  projectId: "ministry-report-f3b01",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function cleanup() {
  console.log("Starting cleanup...");
  // 1. Get all valid parish report IDs
  const parishQuery = await getDocs(collection(db, "parish_reports"));
  const validParishIds = new Set(parishQuery.docs.map(d => d.id));
  
  // 2. Get all attendance_records
  const attQuery = await getDocs(collection(db, "attendance_records"));
  
  let deletedCount = 0;
  for (const docSnap of attQuery.docs) {
    const data = docSnap.data();
    // If the report_id is NOT in validParishIds, it's an orphaned or small-group record!
    if (!validParishIds.has(data.report_id)) {
      await deleteDoc(doc(db, "attendance_records", docSnap.id));
      deletedCount++;
    }
  }
  console.log(`Deleted ${deletedCount} orphaned attendance records from 교구.`);
}

cleanup().then(() => process.exit(0)).catch(console.error);
