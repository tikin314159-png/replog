import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Page } from '../components/Layout'
import { TYPE_LABEL } from '../lib/labels'
import { useActiveSummaries, weightBadgeClass, type Summary } from '../lib/summary'
import { daysBetween, fmtDate, splitSpecies, today } from '../lib/util'
import type { Target, TargetType } from '../types'

const TAB_KEY = 'replog.homeTab'

export function Home() {
  const [tab, setTab] = useState<TargetType>(() => (localStorage.getItem(TAB_KEY) as TargetType) || 'individual')
  const changeTab = (t: TargetType) => {
    setTab(t)
    localStorage.setItem(TAB_KEY, t)
  }

  const data = useActiveSummaries()

  const list = data?.targets.filter((t) => t.type === tab) ?? []
  const counts = {
    individual: data?.targets.filter((t) => t.type === 'individual').length ?? 0,
    group: data?.targets.filter((t) => t.type === 'group').length ?? 0,
  }

  return (
    <Page title="飼育中一覧">
      <div className="mb-3 flex rounded-xl bg-stone-200 p-1">
        {(['individual', 'group'] as TargetType[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => changeTab(t)}
            className={`min-h-11 flex-1 rounded-lg text-base font-semibold ${tab === t ? 'bg-white text-green-800 shadow' : 'text-stone-600'}`}
          >
            {TYPE_LABEL[t]}（{counts[t]}）
          </button>
        ))}
      </div>

      {data && list.length === 0 && <p className="py-12 text-center text-stone-500">{TYPE_LABEL[tab]}はまだ登録されていません</p>}

      <ul className="grid gap-2 sm:grid-cols-2">
        {list.map((t) => (
          <li key={t.id}>
            <TargetCard target={t} summary={data?.summaries.get(t.id) ?? {}} />
          </li>
        ))}
      </ul>

      <Link
        to={`/targets/new?type=${tab}`}
        className="fixed right-4 bottom-20 z-20 flex h-14 items-center gap-1 rounded-full bg-green-700 px-5 text-base font-bold text-white shadow-lg active:bg-green-800"
      >
        ＋ {TYPE_LABEL[tab]}を登録
      </Link>
    </Page>
  )
}

function TargetCard({ target, summary }: { target: Target; summary: Summary }) {
  const t = today()
  const weightDays = summary.lastWeight ? daysBetween(summary.lastWeight.date, t) : undefined
  return (
    <Link to={`/targets/${target.id}`} className="block rounded-2xl bg-white p-4 shadow-sm active:bg-stone-50">
      <div className="flex items-baseline gap-2">
        <span className="truncate text-lg font-bold">{target.name}</span>
        {target.type === 'group' && <span className="shrink-0 rounded-full bg-stone-200 px-2 text-sm">{target.count}頭</span>}
        {splitSpecies(target.species).length > 1 && (
          <span className="shrink-0 rounded-full bg-teal-100 px-2 text-sm text-teal-900">{splitSpecies(target.species).length}種混生</span>
        )}
      </div>
      <div className="truncate text-sm text-stone-500">{target.species || '種名未設定'}</div>
      <dl className="mt-2 grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-lg bg-amber-50 px-2 py-1">
          <dt className="text-xs text-amber-800">前回給餌</dt>
          <dd className="font-semibold">
            {summary.lastFeeding ? (
              <>
                {fmtDate(summary.lastFeeding).slice(5)} <span className="font-normal text-stone-500">({daysBetween(summary.lastFeeding, t)}日前)</span>
              </>
            ) : (
              '—'
            )}
          </dd>
        </div>
        <div className="rounded-lg bg-sky-50 px-2 py-1">
          <dt className="text-xs text-sky-800">前回体重</dt>
          <dd className="font-semibold">{summary.lastWeight ? `${summary.lastWeight.grams}g` : '—'}</dd>
        </div>
      </dl>
      <div className="mt-2">
        <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold ${weightBadgeClass(weightDays)}`}>
          {weightDays === undefined ? '体重未測定' : `⚖️ 前回測定から${weightDays}日経過`}
        </span>
      </div>
    </Link>
  )
}
