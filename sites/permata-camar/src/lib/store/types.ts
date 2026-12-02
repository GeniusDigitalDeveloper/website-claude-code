export type Koleksi = "tetapan" | "skala" | "jenis" | "subjek" | "kelas" | "pelajar" | "markah" | "pengguna" | "meta" | "logo";

export interface Tulis {
  col: Koleksi;
  id: string;
  data: object | null; // null = padam
}

export interface Store {
  mode: "demo" | "firebase";
  list<T>(col: Koleksi, where?: [field: string, value: unknown]): Promise<T[]>;
  get<T>(col: Koleksi, id: string): Promise<T | null>;
  set(col: Koleksi, id: string, data: object): Promise<void>;
  remove(col: Koleksi, id: string): Promise<void>;
  batch(ops: Tulis[]): Promise<void>;
}
