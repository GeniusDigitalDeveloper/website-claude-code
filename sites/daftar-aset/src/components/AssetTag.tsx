import { useLayoutEffect, useRef, useState } from 'react'
import type { Asset, Settings, TagSize } from '../lib/types'
import { TAG_SIZES } from '../lib/types'
import { fmtDateShort } from '../lib/format'
import { scanUrl } from '../lib/codec'
import { QR } from './QR'

interface Props {
  asset: Asset
  settings: Settings
  size: TagSize
}

/** Tag fizikal dalam unit mm — sama untuk pratonton skrin dan cetakan. */
export function AssetTag({ asset, settings, size }: Props) {
  const people = asset.people.filter((p) => p.name.trim())
  const max = size === 'large' ? 4 : 3
  const shown = people.slice(0, max)
  const more = people.length - shown.length
  const meta = [asset.type, asset.brand].filter(Boolean).join(' · ')

  return (
    <div className="tag" data-size={size}>
      <div className="tag-head">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="tag-logo">
          <rect x="3" y="3" width="7" height="7" rx="1.6" />
          <rect x="14" y="3" width="7" height="7" rx="1.6" />
          <rect x="3" y="14" width="7" height="7" rx="1.6" />
          <rect x="14" y="14" width="3" height="3" rx=".6" />
          <rect x="18" y="18" width="3" height="3" rx=".6" />
        </svg>
        <span className="tag-org">{settings.org.trim() || 'Daftar Aset'}</span>
        <span className="tag-flag">Aset berdaftar</span>
      </div>
      <div className="tag-body">
        <div className="tag-qr-col">
          <QR value={scanUrl(asset, settings)} className="tag-qr" label={`Kod QR ${asset.name}`} />
          <div className="tag-code">{asset.code}</div>
        </div>
        <div className="tag-info">
          <div className="tag-name">{asset.name}</div>
          {meta && <div className="tag-meta">{meta}</div>}
          <div className="tag-row">
            <span className="tag-k">Tarikh daftar</span>
            <span className="tag-v">{fmtDateShort(asset.date)}</span>
          </div>
          {size === 'large' && asset.location && (
            <div className="tag-row">
              <span className="tag-k">Lokasi</span>
              <span className="tag-v">{asset.location}</span>
            </div>
          )}
          <div className="tag-k tag-k-people">Penanggungjawab</div>
          <ul className="tag-people">
            {shown.map((p) => (
              <li key={p.id}>
                <span className="tag-dot" />
                <span className="tag-pname">{p.name}</span>
              </li>
            ))}
            {more > 0 && <li className="tag-more">+{more} lagi · imbas QR</li>}
            {people.length === 0 && <li className="tag-more">Belum diisi</li>}
          </ul>
        </div>
      </div>
      <div className="tag-foot">Imbas kod QR untuk maklumat penuh aset ini</div>
    </div>
  )
}

/** Membalut tag dan menskalakannya supaya muat lebar bekas (pratonton skrin). */
export function ScaledTag({ maxScale = 1.6, ...props }: Props & { maxScale?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  const mmPx = 96 / 25.4
  const w = TAG_SIZES[props.size].w * mmPx
  const h = TAG_SIZES[props.size].h * mmPx

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(() => setScale(Math.min(maxScale, el.clientWidth / w)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [w, maxScale])

  return (
    <div ref={ref} className="w-full">
      <div style={{ height: h * scale, width: w * scale, margin: '0 auto' }}>
        <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: w, height: h }} className="tag-shadow">
          <AssetTag {...props} />
        </div>
      </div>
    </div>
  )
}
