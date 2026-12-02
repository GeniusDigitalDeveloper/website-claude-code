/**
 * Ujian security rules Firestore (blok akademik). Jalankan: npm run test:rules
 */
import { deleteApp, initializeApp, type FirebaseApp } from "firebase/app";
import { connectFirestoreEmulator, deleteDoc, doc, getDoc, getFirestore, setDoc, type Firestore } from "firebase/firestore";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const HOST = process.env.FIRESTORE_EMULATOR_HOST;
const PROJECT = "demo-permata-camar";
const PEMILIK = "ffbMUBVbCPeRvhXi9rERu9zLuQC3";
const apps: FirebaseApp[] = [];

function db(uid: string | null, provider = "anonymous"): Firestore {
  const app = initializeApp({ projectId: PROJECT, apiKey: "demo" }, `app-${uid ?? "x"}-${apps.length}`);
  apps.push(app);
  const d = getFirestore(app);
  const [h, p] = HOST!.split(":");
  connectFirestoreEmulator(d, h, Number(p), uid ? { mockUserToken: { sub: uid, user_id: uid, firebase: { sign_in_provider: provider } } as never } : undefined);
  return d;
}
const tolak = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ code: "permission-denied" });

describe.skipIf(!HOST)("firestore.rules akademik", () => {
  let admin: Firestore, anon: Firestore, google: Firestore, googleLain: Firestore, tanpaLog: Firestore;
  beforeAll(async () => {
    await fetch(`http://${HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: "DELETE" });
    admin = db(PEMILIK, "password");
    anon = db("u-anon");
    google = db("u-google", "google.com");
    googleLain = db("u-google-2", "google.com");
    tanpaLog = db(null);
  });
  afterAll(async () => {
    await Promise.all(apps.map((a) => deleteApp(a)));
  });

  it("tanpa log masuk langsung: ditolak", async () => {
    await tolak(getDoc(doc(tanpaLog, "akademik_kelas", "k1")));
  });

  it("MOD TERBUKA (default): pengguna tanpa nama boleh isi kelas, murid, markah", async () => {
    await setDoc(doc(anon, "akademik_kelas", "k1"), { nama: "4 Bestari" });
    await setDoc(doc(anon, "akademik_pelajar", "p1"), { nama: "A", kelasId: "k1" });
    await setDoc(doc(anon, "akademik_markah", "k1__UASA__R-BM"), { kelasId: "k1", data: {} });
    expect((await getDoc(doc(anon, "akademik_kelas", "k1"))).exists()).toBe(true);
  });

  it("MOD TERBUKA: tanpa nama TIDAK boleh ubah tetapan/skala/mod/pengguna atau padam kelas", async () => {
    await tolak(setDoc(doc(anon, "akademik_tetapan", "app"), { namaSekolah: "X" }));
    await tolak(setDoc(doc(anon, "akademik_skala", "GRED_MA"), { bands: [] }));
    await tolak(setDoc(doc(anon, "akademik_meta", "mod"), { daftar: false }));
    await tolak(setDoc(doc(anon, "akademik_pengguna", "u-anon"), { peranan: "admin", kelasIds: [] }));
    await tolak(deleteDoc(doc(anon, "akademik_kelas", "k1")));
  });

  it("MOD TERBUKA: guru boleh muat naik logo slip (gambar kecil sahaja)", async () => {
    const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    await setDoc(doc(anon, "akademik_logo", "slip"), { id: "slip", data: png, w: 1, h: 1, dikemaskini: 1 });
    expect((await getDoc(doc(anon, "akademik_logo", "slip"))).exists()).toBe(true);
    await tolak(setDoc(doc(anon, "akademik_logo", "lain"), { id: "lain", data: png, w: 1, h: 1 }));
    await tolak(setDoc(doc(anon, "akademik_logo", "slip"), { id: "slip", data: "<script>", w: 1, h: 1 }));
    await tolak(setDoc(doc(anon, "akademik_logo", "slip"), { id: "slip", data: "data:image/png;base64," + "A".repeat(400_000), w: 1, h: 1 }));
    await tolak(setDoc(doc(anon, "akademik_logo", "slip"), { id: "slip", data: png, w: 1, h: 1, extra: true }));
    await tolak(getDoc(doc(tanpaLog, "akademik_logo", "slip")));
  });

  it("MOD TERBUKA: tidak boleh daftar profil sendiri", async () => {
    await tolak(setDoc(doc(google, "akademik_pengguna", "u-google"), { nama: "G", email: "g@x", peranan: "staf", kelasIds: [] }));
  });

  it("admin (pemilik) hidupkan MOD DAFTAR", async () => {
    await setDoc(doc(admin, "akademik_meta", "mod"), { daftar: true });
    await setDoc(doc(admin, "akademik_tetapan", "app"), { namaSekolah: "PERMATA CAMAR" });
  });

  it("MOD DAFTAR: tanpa nama terus disekat", async () => {
    await tolak(getDoc(doc(anon, "akademik_kelas", "k1")));
    await tolak(setDoc(doc(anon, "akademik_markah", "k1__UASA__R-BM"), { kelasId: "k1", data: {} }));
  });

  it("MOD DAFTAR: daftar dengan Google sebagai staf → boleh isi semua kelas", async () => {
    await tolak(setDoc(doc(anon, "akademik_pengguna", "u-anon"), { nama: "A", email: "", peranan: "staf", kelasIds: [] }));
    await tolak(setDoc(doc(google, "akademik_pengguna", "u-google"), { nama: "G", email: "g@x", peranan: "admin", kelasIds: [] }));
    await setDoc(doc(google, "akademik_pengguna", "u-google"), { nama: "G", email: "g@x", peranan: "staf", kelasIds: [] });
    await setDoc(doc(google, "akademik_markah", "k1__UASA__R-BM"), { kelasId: "k1", data: { a: 1 } });
    await tolak(setDoc(doc(google, "akademik_tetapan", "app"), { namaSekolah: "X" }));
    await tolak(setDoc(doc(google, "akademik_pengguna", "u-google"), { nama: "G", email: "g@x", peranan: "admin", kelasIds: [] }));
  });

  it("MOD DAFTAR: Google belum daftar tidak boleh baca data", async () => {
    await tolak(getDoc(doc(googleLain, "akademik_kelas", "k1")));
  });

  it("admin boleh hadkan pengguna kepada guru kelas tertentu", async () => {
    await setDoc(doc(admin, "akademik_kelas", "k2"), { nama: "2 Amanah" });
    await setDoc(doc(admin, "akademik_pengguna", "u-google"), { nama: "G", email: "g@x", peranan: "guru", kelasIds: ["k2"] });
    await setDoc(doc(google, "akademik_markah", "k2__UASA__M-SEJ"), { kelasId: "k2", data: {} });
    await tolak(setDoc(doc(google, "akademik_markah", "k1__UASA__R-BM"), { kelasId: "k1", data: {} }));
  });

  it("akaun E-mel/Kata Laluan lain juga admin; akaun Google bukan admin", async () => {
    const adminLain = db("u-admin-lain", "password");
    await setDoc(doc(adminLain, "akademik_tetapan", "app"), { namaSekolah: "PERMATA CAMAR" });
    await setDoc(doc(adminLain, "akademik_pengguna", "u-admin-lain"), { nama: "Admin 2", email: "a2@x", peranan: "admin", kelasIds: [] });
    await tolak(setDoc(doc(googleLain, "akademik_tetapan", "app"), { namaSekolah: "X" }));
  });

  it("tutup MOD DAFTAR → kembali terbuka", async () => {
    await setDoc(doc(admin, "akademik_meta", "mod"), { daftar: false });
    expect((await getDoc(doc(anon, "akademik_kelas", "k1"))).exists()).toBe(true);
  });
});
