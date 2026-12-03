import { useMemo, useState } from 'react'
import { buildPreyList, FeedingPicker, selectionToItems, type PreySelection } from '../components/FeedingPicker'
import { Page } from '../components/Layout'
import { Field, inputCls, PrimaryButton } from '../components/ui'
import { db } from '../db'
import { TYPE_LABEL } from '../lib/labels'
import { useSettings } from '../lib/repo'
import { useActiveSummaries } from '../lib/summary'
import { daysBetween, fmtDate, nowIso, today, uuid } from '../lib/util'
import type { FeedingRecord, TargetType } from '../types'

type Filter = 'all' | TargetType

/** 一括給餌：チェックした対象に同じエサ・数量をまとめて記録 */
export function BulkFeeding() {
  const data = useActiveSummaries()
  const settings = useSettings()
  const preyList = useMemo(() => buildPreyList(settings.preyPresets), [settings.preyPresets])

  const [date, setDate] = useState(today())
  const [filter, setFilter] = useState<Filter>('all')
  const [checked, setChecked] = useState<Set<string>>(new Set())
  const [prey, setPrey] = useState<PreySelection>(new Map())
  const [toast, setToast] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const targets = (data?.targets ?? []).filter((t) => filter === 'all' || t.type === filter)
  const visibleIds = targets.map((t) => t.id)
  const allVisibleChecked = visibleIds.length > 0 && visibleIds.every((id) => checked.has(id))
  const items = selectionToItems(preyList, prey)
  const canSave = checked.size > 0 && items.length > 0 && /^\d{4}-\d{2}-\d{2}$/.test(date) && !saving

  function toggle(id: string) {
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function toggleAllVisible() {
    setChecked((prev) => {
      const next = new Set(prev)
      if (allVisibleChecked) visibleIds.forEach((id) => next.delete(id))
      else visibleIds.forEach((id) => next.add(id))
      return next
    })
  }

  async function save() {
    if (!canSave) return
    setSaving(true)
    const now = nowIso()
    const records: FeedingRecord[] = [...checked].map((targetId) => ({
      id: uuid(),
      targetId,
      date,
      eventType: 'feeding',
      items: items.map((i) => ({ ...i })),
      createdAt: now,
    }))
    await db.records.bulkAdd(records)
    const summary = items.map((i) => `${i.preyName}×${i.quantity}`).join('、')
    setToast(`${records.length}件に記録しました（${summary}）`)
    // 連続入力用：対象のチェックだけ外し、エサ選択は残す
    setChecked(new Set())
    setSaving(false)
    setTimeout(() => setToast(null), 3000)
  }

  return (
    <Page title="一括給餌">
      <div className="space-y-5 pb-20">
        <Field label="給餌日">
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>

        {/* 対象選択 */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-bold text-stone-600">① 対象を選ぶ（{checked.size}件選択中）</h2>
            <button type="button" onClick={toggleAllVisible} className="rounded-lg px-3 py-2 text-sm font-semibold text-green-800 active:bg-green-100">
              {allVisibleChecked ? '全解除' : '全選択'}
            </button>
          </div>
          <div className="mb-2 flex gap-1 rounded-xl bg-stone-200 p-1">
            {(['all', 'individual', 'group'] as Filter[]).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`min-h-10 flex-1 rounded-lg text-sm font-semibold ${filter === f ? 'bg-white text-green-800 shadow' : 'text-stone-600'}`}
              >
                {f === 'all' ? 'すべて' : TYPE_LABEL[f]}
              </button>
            ))}
          </div>
          {data && targets.length === 0 && <p className="py-6 text-center text-stone-500">飼育中の対象がありません</p>}
          <ul className="space-y-2">
            {targets.map((t) => {
              const on = checked.has(t.id)
              const last = data?.summaries.get(t.id)?.lastFeeding
              const fedOnDate = last !== undefined && last >= date
              return (
                <li key={t.id}>
                  <label
                    className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 ${
                      on ? 'border-green-600 bg-green-50' : 'border-stone-300 bg-white'
                    }`}
                  >
                    <input type="checkbox" className="h-7 w-7 shrink-0 accent-green-700" checked={on} onChange={() => toggle(t.id)} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-2">
                        <span className="truncate text-base font-bold">{t.name}</span>
                        {t.type === 'group' && <span className="shrink-0 text-sm text-stone-500">{t.count}頭</span>}
                      </span>
                      <span className="block truncate text-sm text-stone-500">
                        前回 {last ? `${fmtDate(last).slice(5)}（${daysBetween(last, today())}日前）` : '—'}
                      </span>
                    </span>
                    {fedOnDate && <span className="shrink-0 rounded-full bg-amber-200 px-2 py-0.5 text-xs font-bold text-amber-900">記録済</span>}
                  </label>
                </li>
              )
            })}
          </ul>
        </section>

        {/* エサ選択 */}
        <section>
          <h2 className="mb-2 text-sm font-bold text-stone-600">② エサと数量（複数選択可・1対象あたり）</h2>
          <FeedingPicker preyList={preyList} quantityPresets={settings.quantityPresets} selected={prey} onChange={setPrey} />
        </section>
      </div>

      {/* 保存バー */}
      <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+3.75rem)] z-20 px-3 pb-2">
        <div className="mx-auto max-w-3xl">
          {toast && <div className="mb-2 rounded-xl bg-stone-800 px-4 py-3 text-sm font-medium text-white shadow-lg">✅ {toast}</div>}
          <PrimaryButton type="button" onClick={save} disabled={!canSave} className="w-full shadow-lg">
            {checked.size === 0 ? '対象を選択してください' : items.length === 0 ? 'エサを選択してください' : `${checked.size}件に給餌を記録`}
          </PrimaryButton>
        </div>
      </div>
    </Page>
  )
}
