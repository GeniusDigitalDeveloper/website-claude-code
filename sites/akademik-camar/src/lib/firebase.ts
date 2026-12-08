"use client";
import { getApp, getApps, initializeApp } from "firebase/app";

// Projek Firebase sedia ada "permata-camar" (app web Akademik Camar). Jangan tukar.
export const firebaseConfig = {
  apiKey: "AIzaSyCF1lY3_0j0aGMwFnjWNMG3KiNB6mGzKtw",
  authDomain: "permata-camar.firebaseapp.com",
  databaseURL: "https://permata-camar-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "permata-camar",
  storageBucket: "permata-camar.firebasestorage.app",
  messagingSenderId: "245945487775",
  appId: "1:245945487775:web:38e74a7aa7b33e2b58adaa",
  measurementId: "G-HJ6VZ6SKE5",
};

export const fbApp = () => (getApps().length ? getApp() : initializeApp(firebaseConfig));

/** Koleksi Firestore Akademik Camar — semua berawalan "akd_" supaya tidak bercampur dengan app lain. */
export const KOL = {
  pelajar: "akd_pelajar",
  tetapan: "akd_tetapan", // dokumen "utama"
  log: "akd_log",
} as const;

/** Nod Realtime Database Akademik Camar (meta kemas kini sahaja). */
export const RTDB_META = "akademikCamar/meta";
