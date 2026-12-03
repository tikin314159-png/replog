import { toPng } from 'html-to-image'
import { useRef, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ageBase, downloadDataUrl, fileStamp, safeFileName } from '../lib/export'
import { daysBetween, fmtDate } from '../lib/util'
import type { Target, WeightRecord } from '../types'
import { SecondaryButton, Segmented } from './ui'

type Axis = 'date' | 'age'

const toUtc = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return Date.UTC(y, m - 1, d)
}
const fmtUtc = (ms: number, withYear: boolean) => {
  const d = new Date(ms)
  return withYear ? `${d.getUTCFullYear()}/${d.getUTCMonth() + 1}/${d.getUTCDate()}` : `${d.getUTCMonth() + 1}/${d.getUTCDate()}`
}

/** 体重推移グラフ（日付軸／経過日数軸の切替・PNG保存） */
export function GrowthChart({ target, weights }: { target: Target; weights: WeightRecord[] }) {
  const base = ageBase(target)
  const [axis, setAxis] = useState<Axis>('date')
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const effectiveAxis: Axis = axis === 'age' && base ? 'age' : 'date'

  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date))
  const data = sorted.map((w) => ({
    x: effectiveAxis === 'age' ? daysBetween(base!.date, w.date) : toUtc(w.date),
    date: w.date,
    w: w.weightGrams,
  }))
  const spansYears = sorted.length > 0 && sorted[0].date.slice(0, 4) !== sorted[sorted.length - 1].date.slice(0, 4)

  async function savePng() {
    if (!ref.current) return
    setBusy(true)
    try {
      const width = ref.current.offsetWidth
      const dataUrl = await toPng(ref.current, {
        backgroundColor: '#ffffff',
        pixelRatio: Math.max(2, Math.min(4, 1600 / width)),
      })
      downloadDataUrl(dataUrl, `${safeFileName(target.name)}-weight-${effectiveAxis}-${fileStamp()}.png`)
    } catch (e) {
      alert(`画像の作成に失敗しました: ${e instanceof Error ? e.message : e}`)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <Segmented
        value={effectiveAxis}
        onChange={setAxis}
        options={[
          { value: 'date', label: '日付軸' },
          { value: 'age', label: base ? `経過日数軸（${base.label}=0）` : '経過日数軸' },
        ]}
      />
      {!base && axis === 'age' && <p className="text-sm text-amber-800">孵化日または採集日を登録すると経過日数軸で表示できます。</p>}

      {/* この div がそのまま PNG になる */}
      <div ref={ref} className="rounded-xl bg-white p-3">
        <div className="mb-1 px-1">
          <div className="text-base font-bold text-stone-900">{target.name} の体重推移</div>
          <div className="text-xs text-stone-500">
            {[target.species, effectiveAxis === 'age' && base ? `${base.label} ${fmtDate(base.date)} を0日` : null].filter(Boolean).join('｜')}
          </div>
        </div>
        <div className="h-64 w-full sm:h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 16, bottom: 8, left: 0 }}>
              <CartesianGrid stroke="#e7e5e4" strokeDasharray="3 3" />
              <XAxis
                dataKey="x"
                type="number"
                domain={['dataMin', 'dataMax']}
                tickFormatter={(v: number) => (effectiveAxis === 'age' ? `${v}日` : fmtUtc(v, spansYears))}
                tick={{ fontSize: 12, fill: '#57534e' }}
                tickCount={6}
                padding={{ left: 12, right: 12 }}
              />
              <YAxis
                dataKey="w"
                domain={['auto', 'auto']}
                tick={{ fontSize: 12, fill: '#57534e' }}
                width={48}
                unit="g"
                allowDecimals
              />
              <Tooltip
                labelFormatter={(_, payload) => {
                  const p = payload?.[0]?.payload as { date: string; x: number } | undefined
                  if (!p) return ''
                  return effectiveAxis === 'age' ? `${fmtDate(p.date)}（${p.x}日目）` : fmtDate(p.date)
                }}
                formatter={(v) => [`${v} g`, '体重']}
              />
              <Line type="monotone" dataKey="w" stroke="#15803d" strokeWidth={2.5} dot={{ r: 4, fill: '#15803d' }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <SecondaryButton type="button" onClick={savePng} disabled={busy || data.length === 0} className="w-full">
        {busy ? '作成中…' : '🖼️ PNG画像として保存'}
      </SecondaryButton>
    </div>
  )
}
