// src/app/core/firebase.init.ts
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyB50pdCDi6S6akg2Xf2rRG8KFbfvMZIfk8",
  authDomain: "wallpaperappbd-b09a6.firebaseapp.com",
  projectId: "wallpaperappbd-b09a6",
  storageBucket: "wallpaperappbd-b09a6.appspot.com", // 👈 CORREGIDO
  messagingSenderId: "680069634402",
  appId: "1:680069634402:web:885a7ef411498064c1f43b"
};

// Inicializamos Firebase
export const firebaseApp = initializeApp(firebaseConfig);

// Exporta auth para usar en AuthService
export const firebaseAuth = getAuth(firebaseApp);
