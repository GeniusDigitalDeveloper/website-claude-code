import { useEffect, useState } from 'react'
import { Copy, Minus, Plus } from 'lucide-react'
import { duplicateAsset, nextCode, useStore } from '../lib/store'
import { go } from '../lib/router'
import type { Asset } from '../lib/types'
import { Sheet, useToast } from './ui'

/** Duplikat aset: ID aset dan QR baharu, teks lain kekal sama. Boleh buat beberapa salinan sekali gus. */
export function DuplicateSheet({ asset, onClose }: { asset: Asset | null; onClose: () => void }) {
  const { settings } = useStore()
  const toast = useToast()
  const [n, setN] = useState(1)
  const [toPrint, setToPrint] = useState(false)

  useEffect(() => {
    if (asset) {
      setN(1)
      setToPrint(false)
    }
  }, [asset])

  const prefix = asset?.code.match(/^([A-Z0-9]+)-\d{4}-\d+$/)?.[1] || settings.prefix
  const first = asset ? nextCode(prefix, asset.date) : ''
  const m = first.match(/^(.*-)(\d+)$/)
  const last = m ? `${m[1]}${String(parseInt(m[2], 10) + n - 1).padStart(m[2].length, '0')}` : first

  function run() {
    if (!asset) return
    const made = duplicateAsset(asset.id, n)
    if (!made.length) return
    toast(made.length === 1 ? `Salinan dicipta: ${made[0].code}` : `${made.length} salinan dicipta`)
    onClose()
    if (toPrint) go(`/cetak/${made.map((a) => a.id).join(',')}`)
    else if (made.length === 1) go(`/aset/${made[0].id}`)
    else go('/aset')
  }

  return (
    <Sheet open={!!asset} onClose={onClose} title="Duplikat aset">
      {asset && (
        <>
          <div className="mb-4 rounded-2xl bg-white/70 p-3">
            <p className="truncate font-semibold text-ink">{asset.name}</p>
            <p className="text-[13px] text-muted">
              {asset.code} · {asset.type} · {asset.people.length} penanggungjawab
            </p>
          </div>
          <p className="mb-4 text-[14px] text-muted">
            Setiap salinan dapat <b className="text-ink">ID aset dan kod QR baharu</b>. Nama, jenis, jenama, lokasi, tarikh, penanggungjawab dan catatan kekal sama.
          </p>
          <div className="mb-4 flex items-center justify-between gap-3">
            <span className="field-label">Bilangan salinan</span>
            <div className="flex items-center gap-2">
              <button className="btn btn-icon btn-light" aria-label="Kurangkan" onClick={() => setN((x) => Math.max(1, x - 1))}>
                <Minus size={18} />
              </button>
              <input
                className="input !w-16 text-center text-lg font-bold tabular-nums"
                inputMode="numeric"
                aria-label="Bilangan salinan"
                value={n}
                onChange={(e) => setN(Math.max(1, Math.min(100, parseInt(e.target.value.replace(/\D/g, '') || '1', 10))))}
              />
              <button className="btn btn-icon btn-light" aria-label="Tambah" onClick={() => setN((x) => Math.min(100, x + 1))}>
                <Plus size={18} />
              </button>
            </div>
          </div>
          <p className="mb-4 rounded-2xl bg-leaf-100/70 p-3 text-center text-[14px] font-semibold tabular-nums text-leaf-900">
            {n === 1 ? `ID baharu: ${first}` : `ID baharu: ${first} hingga ${last}`}
          </p>
          <label className="mb-5 flex cursor-pointer items-center gap-3 rounded-2xl bg-white/50 p-3">
            <input type="checkbox" className="h-5 w-5 accent-emerald-600" checked={toPrint} onChange={(e) => setToPrint(e.target.checked)} />
            <span className="text-[14px] font-medium text-ink">Terus ke halaman cetak tag salinan baharu</span>
          </label>
          <button className="btn btn-leaf w-full !min-h-[3.1rem]" onClick={run}>
            <Copy size={18} /> Duplikat {n > 1 ? `${n} salinan` : ''}
          </button>
        </>
      )}
    </Sheet>
  )
}
