/** Mod pratonton (artifact): data contoh dalam pelayar, tiada Firebase dan tiada log masuk. */
export const DEMO = import.meta.env.VITE_DEMO === '1'

/** Alamat rasmi sistem (pautan QR lalai). Kosong = alamat laman semasa. */
export const PUBLIC_URL: string = import.meta.env.VITE_PUBLIC_URL || ''

/** Cap versi binaan (git tree). Dibanding dengan version.json untuk kemas kini automatik. */
export const BUILD: string = import.meta.env.VITE_BUILD || 'dev'
