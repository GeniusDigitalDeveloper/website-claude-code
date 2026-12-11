const BULAN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember']
const BULAN_PENDEK = ['Jan', 'Feb', 'Mac', 'Apr', 'Mei', 'Jun', 'Jul', 'Ogo', 'Sep', 'Okt', 'Nov', 'Dis']

/** Tarikh tempatan hari ini dalam format YYYY-MM-DD */
export function todayISO(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function parts(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return { y, m, d }
}

export function fmtDate(iso: string): string {
  if (!iso) return '-'
  const { y, m, d } = parts(iso)
  return `${d} ${BULAN[m - 1] ?? ''} ${y}`
}

export function fmtDateShort(iso: string): string {
  if (!iso) return '-'
  const { y, m, d } = parts(iso)
  return `${String(d).padStart(2, '0')} ${BULAN_PENDEK[m - 1] ?? ''} ${y}`
}

export function daysAgo(iso: string): string {
  if (!iso) return ''
  const { y, m, d } = parts(iso)
  const then = new Date(y, m - 1, d).getTime()
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  const days = Math.round((today - then) / 86400000)
  if (days <= 0) return days === 0 ? 'Hari ini' : 'Akan datang'
  if (days === 1) return 'Semalam'
  if (days < 30) return `${days} hari lalu`
  if (days < 365) return `${Math.floor(days / 30)} bulan lalu`
  const yrs = Math.floor(days / 365)
  return `${yrs} tahun lalu`
}

export function initials(name: string): string {
  const words = name
    .replace(/\b(bin|binti|bt|b\.|a\/l|a\/p|al|ap)\b/gi, ' ')
    .split(/\s+/)
    .filter(Boolean)
  if (!words.length) return '?'
  return (words[0][0] + (words.length > 1 ? words[1][0] : '')).toUpperCase()
}

export function greeting(): string {
  const h = new Date().getHours()
  if (h < 12) return 'Selamat pagi'
  if (h < 15) return 'Selamat tengah hari'
  if (h < 19) return 'Selamat petang'
  return 'Selamat malam'
}
