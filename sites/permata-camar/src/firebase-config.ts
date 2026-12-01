import type { FirebaseOptions } from "firebase/app";

/**
 * ================================================================
 *  TAMPAL CONFIG FIREBASE DI SINI
 *  Firebase Console → Project settings → Your apps → Web app → Config
 *  Ganti `null` dengan objek config, contoh:
 *
 *  // NEXT_PUBLIC_MOD_DEMO=1 → paksa mod demo (untuk ujian QA tempatan sahaja)
export const firebaseConfig: FirebaseOptions | null = process.env.NEXT_PUBLIC_MOD_DEMO === "1" ? null : {
 *    apiKey: "AIza...",
 *    authDomain: "permata-camar.firebaseapp.com",
 *    projectId: "permata-camar",
 *    storageBucket: "permata-camar.firebasestorage.app",
 *    messagingSenderId: "1234567890",
 *    appId: "1:1234567890:web:abcdef",
 *  };
 *
 *  Selagi `null`, sistem berjalan dalam MOD DEMO (data dalam browser sahaja).
 * ================================================================
 */
// NEXT_PUBLIC_MOD_DEMO=1 → paksa mod demo (untuk ujian QA tempatan sahaja)
export const firebaseConfig: FirebaseOptions | null = process.env.NEXT_PUBLIC_MOD_DEMO === "1" ? null : {
  apiKey: "AIzaSyCF1lY3_0j0aGMwFnjWNMG3KiNB6mGzKtw",
  authDomain: "permata-camar.firebaseapp.com",
  databaseURL: "https://permata-camar-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "permata-camar",
  storageBucket: "permata-camar.firebasestorage.app",
  messagingSenderId: "245945487775",
  appId: "1:245945487775:web:186f54f159a229fa58adaa",
  measurementId: "G-CXQND4XM16",
};
