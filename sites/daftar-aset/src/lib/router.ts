import { useEffect, useState } from 'react'

export type Route =
  | { name: 'home' }
  | { name: 'register' }
  | { name: 'edit'; id: string }
  | { name: 'assets' }
  | { name: 'detail'; id: string }
  | { name: 'print'; ids: string[] }
  | { name: 'settings' }
  | { name: 'scan'; payload: string }

export function parseHash(hash: string): Route {
  const h = hash.replace(/^#/, '')
  const [, a = '', b = ''] = h.split('/')
  switch (a) {
    case 'a':
      // Paparan imbasan: semua selepas "#/a/" ialah data
      return { name: 'scan', payload: h.slice(3) }
    case 'daftar':
      return { name: 'register' }
    case 'edit':
      return b ? { name: 'edit', id: b } : { name: 'assets' }
    case 'aset':
      return b ? { name: 'detail', id: b } : { name: 'assets' }
    case 'cetak':
      return { name: 'print', ids: b ? b.split(',').filter(Boolean) : [] }
    case 'tetapan':
      return { name: 'settings' }
    default:
      return { name: 'home' }
  }
}

export function useRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(location.hash))
  useEffect(() => {
    const on = () => setRoute(parseHash(location.hash))
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  return route
}

export function go(path: string) {
  const next = '#' + path
  if (location.hash === next) return
  location.hash = next
  window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
}
