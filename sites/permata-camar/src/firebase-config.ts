import type { FirebaseOptions } from "firebase/app";

/**
 * ================================================================
 *  TAMPAL CONFIG FIREBASE DI SINI
 *  Firebase Console → Project settings → Your apps → Web app → Config
 *  Ganti `null` dengan objek config, contoh:
 *
 *  export const firebaseConfig: FirebaseOptions | null = {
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
export const firebaseConfig: FirebaseOptions | null = null;
