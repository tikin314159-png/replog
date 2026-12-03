import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { db } from '../db'
import { EVENT_COLOR, EVENT_ICON, EVENT_LABEL, summarizeRecord } from '../lib/labels'
import { daysBetween, fmtDate } from '../lib/util'
import type { EventType, LogRecord, Target } from '../types'

export const EVENT_ORDER: EventType[] = ['feeding', 'weight', 'temperature', 'other', 'pairing', 'egg_laying', 'hatching']

export type HistoryFilter = 'all' | EventType

export function parseFilter(v: string | null): HistoryFilter {
  return v && (EVENT_ORDER as string[]).includes(v) ? (v as EventType) : 'all'
}

const byNewest = (a: LogRecord, b: LogRecord) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)

/** 対象・自身の記録・（切り離し個体なら）元ケージの切り離し日以前の給餌/温度ログ */
export function useTargetHistory(id: string) {
  // undefined = 読み込み中, null = 存在しない
  const target = useLiveQuery(async () => (await db.targets.get(id)) ?? null, [id])
  const records = useLiveQuery(async () => (await db.records.where('targetId').equals(id).toArray()).sort(byNewest), [id])
  const targetsById = useLiveQuery(async () => new Map((await db.targets.toArray()).map((t) => [t.id, t])), []) ?? new Map<string, Target>()
  const sourceGroupId = target?.sourceGroupId
  const transferredAt = target?.transferredAt
  const sourceRecords =
    useLiveQuery(async () => {
      if (!sourceGroupId || !transferredAt) return []
      return db.records
        .where('targetId')
        .equals(sourceGroupId)
        .filter((r) => (r.eventType === 'feeding' || r.eventType === 'temperature') && r.date <= transferredAt)
        .toArray()
    }, [sourceGroupId, transferredAt]) ?? []
  return { target, records, sourceRecords, targetsById }
}

interface Props {
  target: Target
  records: LogRecord[]
  sourceRecords: LogRecord[]
  targetsById: Map<string, Target>
  filter: HistoryFilter
  onFilterChange: (f: HistoryFilter) => void
  onEdit: (r: LogRecord) => void
  /** 指定すると最大件数で打ち切り、「すべて表示」リンクを出す */
  limit?: number
}

/** 項目別フィルタ付きの履歴タイムライン */
export function RecordHistory({ target, records, sourceRecords, targetsById, filter, onFilterChange, onEdit, limit }: Props) {
  const [showSource, setShowSource] = useState(true)

  const all: { r: LogRecord; fromSource: boolean }[] = [
    ...records.map((r) => ({ r, fromSource: false })),
    ...(showSource ? sourceRecords.map((r) => ({ r, fromSource: true })) : []),
  ].sort((a, b) => byNewest(a.r, b.r))

  const counts = new Map<EventType, number>()
  for (const { r } of all) counts.set(r.eventType, (counts.get(r.eventType) ?? 0) + 1)

  const filtered = filter === 'all' ? all : all.filter(({ r }) => r.eventType === filter)
  const shown = limit !== undefined ? filtered.slice(0, limit) : filtered
  const hidden = filtered.length - shown.length

  const chip = (active: boolean) =>
    `flex h-10 shrink-0 items-center gap-1 rounded-full px-3 text-sm font-semibold whitespace-nowrap ${
      active ? 'bg-green-700 text-white' : 'bg-white text-stone-700 ring-1 ring-stone-300 active:bg-stone-100'
    }`

  return (
    <div>
      {target.sourceGroupId && (
        <label className="mb-2 flex min-h-11 cursor-pointer items-center gap-2 rounded-xl bg-violet-50 px-3 text-sm text-violet-950">
          <input type="checkbox" className="h-5 w-5 accent-violet-700" checked={showSource} onChange={(e) => setShowSource(e.target.checked)} />
          元ケージの給餌・温度ログ（切り離し日以前・{sourceRecords.length}件）を表示
        </label>
      )}

      {/* 項目フィルタ */}
      <div className="-mx-3 mb-3 flex gap-2 overflow-x-auto px-3 pb-1">
        <button type="button" className={chip(filter === 'all')} onClick={() => onFilterChange('all')}>
          すべて <span className="opacity-70">{all.length}</span>
        </button>
        {EVENT_ORDER.filter((et) => counts.has(et) || filter === et).map((et) => (
          <button key={et} type="button" className={chip(filter === et)} onClick={() => onFilterChange(et)}>
            {EVENT_ICON[et]} {EVENT_LABEL[et]} <span className="opacity-70">{counts.get(et) ?? 0}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="py-6 text-center text-stone-500">{filter === 'all' ? 'まだ記録がありません' : `${EVENT_LABEL[filter]}の記録はありません`}</p>
      )}

      <ol className="space-y-2">
        {shown.map(({ r, fromSource }) =>
          fromSource ? (
            <li key={`src-${r.id}`}>
              <div className="flex items-start gap-3 rounded-xl border border-dashed border-violet-300 bg-violet-50/60 p-3">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl opacity-70 ${EVENT_COLOR[r.eventType]}`}>
                  {EVENT_ICON[r.eventType]}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-2">
                    <span className="font-semibold">{EVENT_LABEL[r.eventType]}</span>
                    <span className="text-sm text-stone-500">{fmtDate(r.date)}</span>
                    <span className="rounded-full bg-violet-200 px-2 text-xs font-semibold text-violet-900">元ケージ</span>
                  </span>
                  <span className="block break-words text-stone-700">{summarizeRecord(r, targetsById)}</span>
                </span>
              </div>
            </li>
          ) : (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onEdit(r)}
                className="flex w-full items-start gap-3 rounded-xl bg-white p-3 text-left shadow-sm active:bg-stone-50"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xl ${EVENT_COLOR[r.eventType]}`}>{EVENT_ICON[r.eventType]}</span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline gap-2">
                    <span className="font-semibold">{EVENT_LABEL[r.eventType]}</span>
                    <span className="text-sm text-stone-500">{fmtDate(r.date)}</span>
                  </span>
                  <span className="block break-words text-stone-800">{summarizeRecord(r, targetsById)}</span>
                  {r.eventType === 'hatching' && <HatchDays record={r} records={records} />}
                </span>
                <span className="self-center text-stone-400">›</span>
              </button>
            </li>
          ),
        )}
      </ol>

      {hidden > 0 && (
        <Link
          to={`/targets/${target.id}/history${filter === 'all' ? '' : `?type=${filter}`}`}
          className="mt-3 flex min-h-12 items-center justify-center rounded-xl border border-green-700 bg-white font-bold text-green-800 active:bg-green-50"
        >
          すべて表示（{filter === 'all' ? '全' : EVENT_LABEL[filter]} {filtered.length}件・残り {hidden}件）›
        </Link>
      )}
    </div>
  )
}

function HatchDays({ record, records }: { record: Extract<LogRecord, { eventType: 'hatching' }>; records: LogRecord[] }) {
  const egg = record.eggLayingRecordId ? records.find((r) => r.id === record.eggLayingRecordId) : undefined
  if (!egg) return null
  return (
    <span className="mt-1 block text-sm text-lime-800">
      {fmtDate(egg.date)} 産卵から {daysBetween(egg.date, record.date)} 日
    </span>
  )
}
