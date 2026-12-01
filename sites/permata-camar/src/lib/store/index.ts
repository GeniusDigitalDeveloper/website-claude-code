import { firebaseConfig } from "@/firebase-config";
import { firestoreStore } from "./firestore";
import { localStore } from "./local";
import type { Store } from "./types";

export type { Koleksi, Store, Tulis } from "./types";

let store: Store | null = null;

export const modFirebase = () => firebaseConfig !== null;

export function getStore(): Store {
  if (!store) store = firebaseConfig ? firestoreStore(firebaseConfig) : localStore();
  return store;
}
