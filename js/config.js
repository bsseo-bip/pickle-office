// Firebase 초기화 (모듈형 ESM CDN, 빌드 없이 GitHub Pages에서 바로 동작)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js";

export const firebaseConfig = {
  apiKey: "AIzaSyDWa57WcKAJz6Mb795pfI_CL4QUF1iksAo",
  authDomain: "pickle-office-2026.firebaseapp.com",
  databaseURL: "https://pickle-office-2026-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "pickle-office-2026",
  storageBucket: "pickle-office-2026.firebasestorage.app",
  messagingSenderId: "258777912363",
  appId: "1:258777912363:web:ff621c0e17630d309e066e"
};

export const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
