import { db, DEFAULT_SETTINGS, type BackupRow } from '../db'
import type { EventType, LogRecord, Settings, Target } from '../types'
import { nowIso } from './util'

export const SCHEMA_VERSION = 1

export interface ExportData {
  schemaVersion: number
  exportedAt: string
  targets: Target[]
  records: LogRecord[]
  settings: Settings
}

export async function buildExport(): Promise<ExportData> {
  const [targets, records, settings] = await Promise.all([db.targets.toArray(), db.records.toArray(), db.settings.get('app')])
  return { schemaVersion: SCHEMA_VERSION, exportedAt: nowIso(), targets, records, settings: settings ?? DEFAULT_SETTINGS }
}

/** 端末内データの最新更新日時（データが無ければ undefined） */
export async function latestLocalTimestamp(): Promise<string | undefined> {
  let max: string | undefined
  const bump = (s?: string) => {
    if (s && (!max || s > max)) max = s
  }
  await db.targets.each((t) => {
    bump(t.updatedAt)
    bump(t.createdAt)
  })
  await db.records.each((r) => {
    bump(r.updatedAt)
    bump(r.createdAt)
  })
  return max
}

// ===== 検査 =====
const EVENT_TYPES: EventType[] = ['feeding', 'weight', 'pairing', 'egg_laying', 'hatching', 'temperature', 'other']
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

export type ValidateResult = { ok: true; data: ExportData } | { ok: false; errors: string[] }

/** 読み込むJSONの構造検査。エラーは最大10件まで返す */
export function validateImport(text: string): ValidateResult {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch (e) {
    return { ok: false, errors: [`JSONとして読み込めません（${e instanceof Error ? e.message : e}）`] }
  }
  const errors: string[] = []
  const err = (m: string) => errors.length < 10 && errors.push(m)

  if (!isObj(raw)) return { ok: false, errors: ['ファイルの最上位がオブジェクトではありません'] }
  for (const k of ['schemaVersion', 'exportedAt', 'targets', 'records', 'settings']) {
    if (!(k in raw)) err(`必須キー "${k}" がありません`)
  }
  if (errors.length) return { ok: false, errors }

  if (raw.schemaVersion !== SCHEMA_VERSION) err(`schemaVersion が ${String(raw.schemaVersion)} です（対応: ${SCHEMA_VERSION}）`)
  if (!isStr(raw.exportedAt) || Number.isNaN(Date.parse(raw.exportedAt))) err('exportedAt が日時文字列ではありません')
  if (!Array.isArray(raw.targets)) err('targets が配列ではありません')
  if (!Array.isArray(raw.records)) err('records が配列ではありません')
  if (!isObj(raw.settings)) err('settings がオブジェクトではありません')
  if (errors.length) return { ok: false, errors }

  const targets = raw.targets as unknown[]
  const records = raw.records as unknown[]
  const settings = raw.settings as Record<string, unknown>

  const targetIds = new Set<string>()
  targets.forEach((t, i) => {
    const at = `targets[${i}]`
    if (!isObj(t)) return err(`${at} がオブジェクトではありません`)
    if (!isStr(t.id) || !t.id) err(`${at}.id がありません`)
    else if (targetIds.has(t.id)) err(`${at}.id が重複しています`)
    else targetIds.add(t.id)
    if (t.type !== 'individual' && t.type !== 'group') err(`${at}.type が不正です`)
    if (!isStr(t.name)) err(`${at}.name がありません`)
    if (t.status !== 'active' && t.status !== 'archived') err(`${at}.status が不正です`)
    if (!isNum(t.count)) err(`${at}.count が数値ではありません`)
  })

  const recordIds = new Set<string>()
  records.forEach((r, i) => {
    const at = `records[${i}]`
    if (!isObj(r)) return err(`${at} がオブジェクトではありません`)
    if (!isStr(r.id) || !r.id) err(`${at}.id がありません`)
    else if (recordIds.has(r.id)) err(`${at}.id が重複しています`)
    else recordIds.add(r.id)
    if (!isStr(r.targetId) || !targetIds.has(r.targetId)) err(`${at}.targetId が存在しない対象を指しています`)
    if (!isStr(r.date) || !DATE_RE.test(r.date)) err(`${at}.date が YYYY-MM-DD ではありません`)
    if (!EVENT_TYPES.includes(r.eventType as EventType)) err(`${at}.eventType が不正です`)
    if (!isStr(r.createdAt)) err(`${at}.createdAt がありません`)
    if (r.eventType === 'feeding' && !Array.isArray(r.items)) err(`${at}.items が配列ではありません`)
    if (r.eventType === 'weight' && !isNum(r.weightGrams)) err(`${at}.weightGrams が数値ではありません`)
  })

  if (!Array.isArray(settings.preyPresets)) err('settings.preyPresets が配列ではありません')
  if (!Array.isArray(settings.quantityPresets) || !settings.quantityPresets.every(isNum)) err('settings.quantityPresets が数値配列ではありません')

  if (errors.length) return { ok: false, errors }
  return {
    ok: true,
    data: {
      schemaVersion: SCHEMA_VERSION,
      exportedAt: raw.exportedAt as string,
      targets: targets as Target[],
      records: records as LogRecord[],
      settings: { ...(settings as unknown as Settings), id: 'app' },
    },
  }
}

// ===== 差し替え・復元 =====
async function replaceAll(targets: Target[], records: LogRecord[], settings: Settings) {
  await db.targets.clear()
  await db.records.clear()
  await db.settings.clear()
  await db.targets.bulkAdd(targets)
  await db.records.bulkAdd(records)
  await db.settings.put({ ...settings, id: 'app' })
}

/** 直前バックアップを保存してから全件差し替え（1トランザクション） */
export async function importReplace(data: ExportData): Promise<void> {
  await db.transaction('rw', [db.targets, db.records, db.settings, db.backups], async () => {
    const [targets, records, settings] = await Promise.all([db.targets.toArray(), db.records.toArray(), db.settings.get('app')])
    const backup: BackupRow = { id: 'pre-import', savedAt: nowIso(), targets, records, settings: settings ?? DEFAULT_SETTINGS }
    await db.backups.put(backup)
    await replaceAll(data.targets, data.records, data.settings)
  })
}

/** 直前バックアップの状態へ戻す */
export async function restoreBackup(): Promise<boolean> {
  return db.transaction('rw', [db.targets, db.records, db.settings, db.backups], async () => {
    const b = await db.backups.get('pre-import')
    if (!b) return false
    await replaceAll(b.targets, b.records, b.settings)
    return true
  })
}
