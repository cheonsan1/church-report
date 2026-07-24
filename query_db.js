import { initializeApp } from "firebase/app";
import { getFirestore, collection, getDocs } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCDkqPgQhsZje_b5l66n8JuEJldj_vBWz0",
  projectId: "ministry-report-f3b01",
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function main() {
  const depts = await getDocs(collection(db, "departments"));
  console.log("Departments:");
  depts.forEach(d => console.log(d.id, d.data()));

  const members = await getDocs(collection(db, "members"));
  console.log("\nMembers:");
  members.forEach(m => console.log(m.id, m.data()));
}

main().catch(console.error);
