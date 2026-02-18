// src/firebase.ts
import { initializeApp, getApps } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  // other config
};

if (!getApps().length) {
  initializeApp(firebaseConfig);
}

export const db = getFirestore();