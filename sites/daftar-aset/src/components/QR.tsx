import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

interface Props {
  value: string
  className?: string
  color?: string
  label?: string
}

const cache = new Map<string, string>()

/** Kod QR sebagai SVG vektor (tajam pada skrin 4K dan semasa dicetak). */
export function QR({ value, className = '', color = '#052e22', label = 'Kod QR aset' }: Props) {
  const key = value + color
  const [svg, setSvg] = useState(() => cache.get(key) ?? '')

  useEffect(() => {
    let alive = true
    if (cache.has(key)) {
      setSvg(cache.get(key)!)
      return
    }
    QRCode.toString(value, { type: 'svg', errorCorrectionLevel: 'M', margin: 0, color: { dark: color, light: '#0000' } })
      .then((s) => {
        const out = s.replace('<svg ', '<svg preserveAspectRatio="xMidYMid meet" shape-rendering="crispEdges" ')
        if (cache.size > 200) cache.clear()
        cache.set(key, out)
        if (alive) setSvg(out)
      })
      .catch(() => alive && setSvg(''))
    return () => {
      alive = false
    }
  }, [key, value, color])

  return (
    <div
      role="img"
      aria-label={label}
      className={`qr ${className}`}
      // SVG ini dijana oleh pustaka qrcode daripada data kita sendiri (hanya elemen path)
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}

export async function qrPngDataUrl(value: string, size = 1024): Promise<string> {
  return QRCode.toDataURL(value, { errorCorrectionLevel: 'M', margin: 2, width: size, color: { dark: '#052e22', light: '#ffffff' } })
}
