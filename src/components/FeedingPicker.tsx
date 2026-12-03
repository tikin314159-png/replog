import type { FeedingItem, PreyPreset } from '../types'
import { Stepper } from './ui'

/** preyId → 数量 */
export type PreySelection = Map<string, number>

/** プリセット＋（編集時）プリセットから消えたエサを合わせた一覧 */
export function buildPreyList(presets: PreyPreset[], extra: FeedingItem[] = []): PreyPreset[] {
  const list = presets.map((p) => ({ id: p.id, name: p.name }))
  for (const i of extra) if (!list.some((p) => p.id === i.preyId)) list.push({ id: i.preyId, name: i.preyName })
  return list
}

export function selectionToItems(preyList: PreyPreset[], selected: PreySelection): FeedingItem[] {
  return preyList.filter((p) => selected.has(p.id)).map((p) => ({ preyId: p.id, preyName: p.name, quantity: selected.get(p.id)! }))
}

/** エサ種類（複数選択）＋数量（プリセットボタン・±）の選択UI */
export function FeedingPicker({
  preyList,
  quantityPresets,
  selected,
  onChange,
}: {
  preyList: PreyPreset[]
  quantityPresets: number[]
  selected: PreySelection
  onChange: (s: PreySelection) => void
}) {
  const toggle = (id: string) => {
    const next = new Map(selected)
    if (next.has(id)) next.delete(id)
    else next.set(id, 1)
    onChange(next)
  }
  const setQty = (id: string, q: number) => onChange(new Map(selected).set(id, q))

  if (preyList.length === 0) {
    return <p className="rounded-xl bg-stone-200 px-3 py-3 text-stone-600">エサ種類が未登録です。設定画面で追加してください。</p>
  }

  return (
    <div className="space-y-2">
      {preyList.map((p) => {
        const on = selected.has(p.id)
        return (
          <div key={p.id} className={`rounded-xl border ${on ? 'border-green-600 bg-green-50' : 'border-stone-300 bg-white'}`}>
            <label className="flex min-h-14 cursor-pointer items-center gap-3 px-3">
              <input type="checkbox" className="h-6 w-6 accent-green-700" checked={on} onChange={() => toggle(p.id)} />
              <span className="text-base font-medium">{p.name}</span>
              {on && <span className="ml-auto text-lg font-bold text-green-800">×{selected.get(p.id)}</span>}
            </label>
            {on && (
              <div className="space-y-2 border-t border-green-200 px-3 py-3">
                <div className="flex flex-wrap gap-2">
                  {quantityPresets.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQty(p.id, q)}
                      className={`h-11 min-w-11 rounded-lg px-2 text-base font-semibold ${
                        selected.get(p.id) === q ? 'bg-green-700 text-white' : 'bg-white text-stone-700 ring-1 ring-stone-300'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
                <Stepper value={selected.get(p.id)!} min={1} onChange={(q) => setQty(p.id, q)} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
