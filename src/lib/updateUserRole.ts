// src/Lib/updateUserRole.ts
import { doc, updateDoc } from "firebase/firestore";
import { db } from "../firebase";

export async function updateUserRole(uid: string, newRole: string): Promise<void> {
  try {
    if (!uid || !newRole) throw new Error("Missing uid or role");
    const userRef = doc(db, "users", uid);
    await updateDoc(userRef, { role: newRole });
    console.log(`Role updated to ${newRole} for ${uid}`);
  } catch (error: any) {
    console.error("Error updating role:", error);
    // rethrow a normalized error so the caller can handle it
    throw new Error(error?.message || "Failed to update role");
  }
}