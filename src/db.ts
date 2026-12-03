import Dexie, { type Table } from 'dexie'
import type { LogRecord, Settings, Target } from './types'

export const DEFAULT_SETTINGS: Settings = {
  id: 'app',
  preyPresets: [
    { id: 'prey-cricket-s', name: 'イエコオロギS' },
    { id: 'prey-cricket-m', name: 'イエコオロギM' },
    { id: 'prey-dubia-s', name: 'デュビアS' },
    { id: 'prey-dubia-m', name: 'デュビアM' },
    { id: 'prey-artificial', name: '人工フード' },
  ],
  quantityPresets: [1, 2, 3, 5, 10, 15, 20, 30],
}

/** Phase 3 のインポート直前バックアップ用スロット */
export interface BackupRow {
  id: 'pre-import'
  savedAt: string
  targets: Target[]
  records: LogRecord[]
  settings: Settings
}

class ReplogDB extends Dexie {
  targets!: Table<Target, string>
  records!: Table<LogRecord, string>
  settings!: Table<Settings, string>
  backups!: Table<BackupRow, string>

  constructor() {
    super('replog')
    this.version(1).stores({
      targets: 'id, type, status, name',
      records: 'id, targetId, date, eventType, [targetId+date]',
      settings: 'id',
      backups: 'id',
    })
    this.on('populate', (tx) => {
      tx.table('settings').add(DEFAULT_SETTINGS)
    })
  }
}

export const db = new ReplogDB()
