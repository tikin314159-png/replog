import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { Target } from '../types'

export interface Summary {
  lastFeeding?: string
  lastWeight?: { date: string; grams: number }
}

/** 飼育中の対象と、各対象の前回給餌日・前回体重 */
export function useActiveSummaries(): { targets: Target[]; summaries: Map<string, Summary> } | undefined {
  return useLiveQuery(async () => {
    const targets = await db.targets.where('status').equals('active').sortBy('name')
    const summaries = new Map<string, Summary>()
    const records = await db.records
      .where('targetId')
      .anyOf(targets.map((t) => t.id))
      .toArray()
    for (const r of records) {
      const s = summaries.get(r.targetId) ?? {}
      if (r.eventType === 'feeding' && (!s.lastFeeding || r.date > s.lastFeeding)) s.lastFeeding = r.date
      if (r.eventType === 'weight' && (!s.lastWeight || r.date >= s.lastWeight.date)) s.lastWeight = { date: r.date, grams: r.weightGrams }
      summaries.set(r.targetId, s)
    }
    return { targets, summaries }
  }, [])
}

/** 体重測定の経過日数バッジ色（14日以上: 注意 / 28日以上: 警告） */
export function weightBadgeClass(days: number | undefined): string {
  if (days === undefined) return 'bg-stone-200 text-stone-600'
  if (days >= 28) return 'bg-red-600 text-white'
  if (days >= 14) return 'bg-amber-400 text-amber-950'
  return 'bg-emerald-100 text-emerald-800'
}
