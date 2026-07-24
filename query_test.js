import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs, query, where } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCDkqPgQhsZje_b5l66n8JuEJldj_vBWz0",
  projectId: "ministry-report-f3b01",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function main() {
  const selectedDept = "b9Hn9ZO5ziiDyXJRBDNe"; // 1교구 ID
  const q = query(collection(db, "members"), where("department_id", "==", selectedDept));
  try {
    const snapshot = await getDocs(q);
    console.log("Empty?", snapshot.empty);
    const uniqueAreas = Array.from(new Set(snapshot.docs.map(doc => doc.data().area))).sort();
    console.log("uniqueAreas:", uniqueAreas);
  } catch (error) {
    console.error("Error:", error);
  }
}

main().catch(console.error);
