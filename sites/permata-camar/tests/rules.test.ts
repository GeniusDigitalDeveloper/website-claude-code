/**
 * Ujian security rules Firestore. Jalankan:
 *   npm run test:rules   (firebase emulators:exec)
 */
import { deleteApp, initializeApp, type FirebaseApp } from "firebase/app";
import { connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc, writeBatch, type Firestore } from "firebase/firestore";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const HOST = process.env.FIRESTORE_EMULATOR_HOST;
const PROJECT = "demo-permata-camar";
const apps: FirebaseApp[] = [];

function db(uid: string | null): Firestore {
  const app = initializeApp({ projectId: PROJECT, apiKey: "demo" }, `app-${uid ?? "anon"}-${apps.length}`);
  apps.push(app);
  const d = getFirestore(app);
  const [h, p] = HOST!.split(":");
  connectFirestoreEmulator(d, h, Number(p), uid ? { mockUserToken: { sub: uid, user_id: uid } } : undefined);
  return d;
}
const tolak = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ code: "permission-denied" });

describe.skipIf(!HOST)("firestore.rules", () => {
  let admin: Firestore, guru: Firestore, warden: Firestore, anon: Firestore;
  beforeAll(async () => {
    await fetch(`http://${HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
    admin = db("u-admin");
    guru = db("u-guru");
    warden = db("u-warden");
    anon = db(null);
  });
  afterAll(async () => {
    await Promise.all(apps.map((a) => deleteApp(a)));
  });

  it("pengguna pertama boleh bootstrap sebagai admin", async () => {
    const b = writeBatch(admin);
    b.set(doc(admin, "akademik_meta", "bootstrap"), { uid: "u-admin" });
    b.set(doc(admin, "akademik_pengguna", "u-admin"), { nama: "Admin", email: "a@x", peranan: "admin", kelasIds: [] });
    await b.commit();
  });

  it("pengguna kedua TIDAK boleh bootstrap / jadi admin sendiri", async () => {
    const b = writeBatch(guru);
    b.set(doc(guru, "akademik_meta", "bootstrap"), { uid: "u-guru" });
    b.set(doc(guru, "akademik_pengguna", "u-guru"), { nama: "Guru", email: "g@x", peranan: "admin", kelasIds: [] });
    await tolak(b.commit());
    await tolak(setDoc(doc(guru, "akademik_pengguna", "u-guru"), { nama: "Guru", email: "g@x", peranan: "admin", kelasIds: [] }));
    await tolak(setDoc(doc(guru, "akademik_pengguna", "u-guru"), { nama: "Guru", email: "g@x", peranan: "menunggu", kelasIds: ["k1"] }));
  });

  it("daftar sebagai menunggu dibenarkan, tetapi tiada akses data", async () => {
    await setDoc(doc(guru, "akademik_pengguna", "u-guru"), { nama: "Guru", email: "g@x", peranan: "menunggu", kelasIds: [] });
    await setDoc(doc(warden, "akademik_pengguna", "u-warden"), { nama: "Warden", email: "w@x", peranan: "menunggu", kelasIds: [] });
    await setDoc(doc(admin, "akademik_kelas", "k1"), { nama: "4 Bestari", peringkat: "RENDAH", tahun: 4 });
    await setDoc(doc(admin, "akademik_kelas", "k2"), { nama: "2 Amanah", peringkat: "MENENGAH", tahun: 2 });
    await tolak(getDoc(doc(guru, "akademik_kelas", "k1")));
  });

  it("tanpa log masuk: semua ditolak", async () => {
    await tolak(getDoc(doc(anon, "akademik_kelas", "k1")));
    await tolak(setDoc(doc(anon, "akademik_markah", "x"), { kelasId: "k1" }));
  });

  it("admin luluskan guru (k1) dan warden (k2)", async () => {
    await setDoc(doc(admin, "akademik_pengguna", "u-guru"), { nama: "Guru", email: "g@x", peranan: "guru", kelasIds: ["k1"] });
    await setDoc(doc(admin, "akademik_pengguna", "u-warden"), { nama: "Warden", email: "w@x", peranan: "warden", kelasIds: ["k2"] });
  });

  it("guru: baca semua, tulis kelas sendiri sahaja", async () => {
    expect((await getDoc(doc(guru, "akademik_kelas", "k2"))).exists()).toBe(true);
    await setDoc(doc(guru, "akademik_markah", "k1__UASA__R-BM"), { kelasId: "k1", data: {} });
    await setDoc(doc(guru, "akademik_pelajar", "p1"), { nama: "A", kelasId: "k1" });
    await tolak(setDoc(doc(guru, "akademik_markah", "k2__UASA__M-SEJ"), { kelasId: "k2", data: {} }));
    await tolak(setDoc(doc(guru, "akademik_pelajar", "p1"), { nama: "A", kelasId: "k2" })); // pindah ke kelas lain
    await tolak(setDoc(doc(guru, "akademik_markah", "k1__UASA__R-BM"), { kelasId: "k2", data: {} })); // tukar kelasId
  });

  it("guru tidak boleh ubah kelas, skala, tetapan atau peranan sendiri", async () => {
    await tolak(setDoc(doc(guru, "akademik_kelas", "k1"), { nama: "X" }));
    await tolak(setDoc(doc(guru, "akademik_skala", "GRED_MA"), { bands: [] }));
    await tolak(setDoc(doc(guru, "akademik_tetapan", "app"), { namaSekolah: "X" }));
    await tolak(setDoc(doc(guru, "akademik_pengguna", "u-guru"), { nama: "Guru", email: "g@x", peranan: "admin", kelasIds: ["k1", "k2"] }));
    await tolak(getDoc(doc(guru, "akademik_pengguna", "u-admin")));
  });

  it("warden: tulis markah kelas k2 sahaja", async () => {
    await setDoc(doc(warden, "akademik_markah", "k2__UASA__M-SEJ"), { kelasId: "k2", data: {} });
    await tolak(setDoc(doc(warden, "akademik_markah", "k1__UASA__R-BM"), { kelasId: "k1", data: {} }));
  });

  it("admin: tulis semua", async () => {
    await setDoc(doc(admin, "akademik_skala", "GRED_MA"), { id: "GRED_MA", bands: [] });
    await setDoc(doc(admin, "akademik_markah", "k2__UASA__M-BM"), { kelasId: "k2", data: {} });
  });
});
