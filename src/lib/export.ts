import { EVENT_LABEL, summarizeRecord } from './labels'
import { daysBetween, fmtDate } from './util'
import type { LogRecord, Target, WeightRecord } from '../types'

// ===== ファイル・クリップボード =====
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a')
  a.href = dataUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
}

/** クリップボードへコピー（非セキュアコンテキストでは execCommand にフォールバック） */
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* fallthrough */
  }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  const ok = document.execCommand('copy')
  ta.remove()
  return ok
}

/** YYYYMMDD-HHmm（ローカル時刻） */
export function fileStamp(d = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}`
}

/** ファイル名に使えない文字を置換 */
export function safeFileName(s: string): string {
  return s.replace(/[\\/:*?"<>|\s]+/g, '_')
}

// ===== 表データ =====
export interface Table {
  headers: string[]
  rows: (string | number)[][]
}

export function toMarkdown({ headers, rows }: Table): string {
  const esc = (v: string | number) => String(v).replaceAll('|', '\\|').replaceAll('\n', ' ')
  const align = headers.map((_, i) => (rows.length > 0 && rows.every((r) => typeof r[i] === 'number') ? '---:' : '---'))
  return [`| ${headers.map(esc).join(' | ')} |`, `| ${align.join(' | ')} |`, ...rows.map((r) => `| ${r.map(esc).join(' | ')} |`)].join('\n')
}

/** Excel で文字化けしないよう BOM 付き CSV */
export function toCsvBlob({ headers, rows }: Table): Blob {
  const esc = (v: string | number) => {
    const s = String(v)
    return /[",\n\r]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
  }
  const body = [headers, ...rows].map((r) => r.map(esc).join(',')).join('\r\n')
  return new Blob(['\uFEFF', body], { type: 'text/csv;charset=utf-8' })
}

/** 経過日数の起点（孵化日 > 採集日） */
export function ageBase(target: Target): { date: string; label: string } | undefined {
  if (target.hatchDate) return { date: target.hatchDate, label: '孵化日' }
  if (target.collectionDate) return { date: target.collectionDate, label: '採集日' }
  return undefined
}

export function weightTable(target: Target, weights: WeightRecord[]): Table {
  const base = ageBase(target)
  const sorted = [...weights].sort((a, b) => a.date.localeCompare(b.date))
  const headers = ['日付', ...(base ? [`経過日数（${base.label}=0）`] : []), '体重(g)', '前回比(g)']
  const rows = sorted.map((w, i) => {
    const diff = i === 0 ? '—' : formatDiff(w.weightGrams - sorted[i - 1].weightGrams)
    return [fmtDate(w.date), ...(base ? [daysBetween(base.date, w.date)] : []), w.weightGrams, diff]
  })
  return { headers, rows }
}

function formatDiff(d: number): string {
  const r = Math.round(d * 100) / 100
  return r > 0 ? `+${r}` : String(r)
}

const BREEDING_TYPES = new Set(['pairing', 'egg_laying', 'hatching'])

export function isBreeding(r: LogRecord): boolean {
  return BREEDING_TYPES.has(r.eventType)
}

export function breedingTable(records: LogRecord[], targetsById: Map<string, Target>): Table {
  const sorted = records.filter(isBreeding).sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
  const byId = new Map(records.map((r) => [r.id, r]))
  return {
    headers: ['日付', 'イベント', '内容'],
    rows: sorted.map((r) => {
      let detail = summarizeRecord(r, targetsById)
      if (r.eventType === 'hatching' && r.eggLayingRecordId) {
        const egg = byId.get(r.eggLayingRecordId)
        if (egg) detail += `（${fmtDate(egg.date)} 産卵から${daysBetween(egg.date, r.date)}日）`
      }
      return [fmtDate(r.date), EVENT_LABEL[r.eventType], detail]
    }),
  }
}
