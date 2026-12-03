import { useLiveQuery } from 'dexie-react-hooks'
import { db, DEFAULT_SETTINGS } from '../db'
import type { ArchiveReason, LogRecord, Settings, Target } from '../types'
import { nowIso, uuid } from './util'

// ===== Target =====
export type TargetInput = Omit<Target, 'id' | 'status' | 'createdAt' | 'updatedAt' | 'archiveReason' | 'archivedAt'>

export async function createTarget(input: TargetInput): Promise<string> {
  const now = nowIso()
  const t: Target = { ...input, id: uuid(), status: 'active', createdAt: now, updatedAt: now }
  await db.targets.add(t)
  return t.id
}

export async function updateTarget(id: string, patch: Partial<Target>): Promise<void> {
  await db.targets.update(id, { ...patch, updatedAt: nowIso() })
}

export async function archiveTarget(id: string, reason: ArchiveReason, date: string): Promise<void> {
  await updateTarget(id, { status: 'archived', archiveReason: reason, archivedAt: date })
}

export async function unarchiveTarget(id: string): Promise<void> {
  const t = await db.targets.get(id)
  if (!t) return
  const { archiveReason: _r, archivedAt: _a, ...rest } = t
  await db.targets.put({ ...rest, status: 'active', updatedAt: nowIso() })
}

/** 対象と、その対象の全記録を削除 */
export async function deleteTarget(id: string): Promise<void> {
  await db.transaction('rw', db.targets, db.records, async () => {
    await db.records.where('targetId').equals(id).delete()
    await db.targets.delete(id)
  })
}

/**
 * 複数飼育ケージから1個体を単独管理へ切り離す。
 * 新しい individual に sourceGroupId / transferredAt をセットし、元ケージの頭数を1減らす（0未満にしない）。
 */
export async function splitFromGroup(
  groupId: string,
  input: Pick<Target, 'name' | 'species' | 'sex' | 'hatchDate' | 'collectionDate' | 'origin'>,
  transferredAt: string,
): Promise<string> {
  return db.transaction('rw', db.targets, async () => {
    const group = await db.targets.get(groupId)
    if (!group || group.type !== 'group') throw new Error('元ケージが見つかりません')
    const now = nowIso()
    const t: Target = {
      ...input,
      id: uuid(),
      type: 'individual',
      count: 1,
      status: 'active',
      sourceGroupId: groupId,
      transferredAt,
      createdAt: now,
      updatedAt: now,
    }
    await db.targets.add(t)
    await db.targets.update(groupId, { count: Math.max(0, group.count - 1), updatedAt: now })
    return t.id
  })
}

// ===== Record =====
/** 新規なら id/createdAt を付与、既存なら updatedAt を更新して保存 */
export async function saveRecord(r: LogRecord): Promise<void> {
  const now = nowIso()
  if (!r.id) {
    await db.records.add({ ...r, id: uuid(), createdAt: now })
  } else {
    await db.records.put({ ...r, updatedAt: now })
  }
}

export async function deleteRecord(id: string): Promise<void> {
  await db.records.delete(id)
}

// ===== Settings =====
export function useSettings(): Settings {
  return useLiveQuery(() => db.settings.get('app'), []) ?? DEFAULT_SETTINGS
}
