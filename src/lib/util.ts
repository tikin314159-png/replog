/** UUID生成（非セキュアコンテキスト=LAN内httpでのスマホ確認時にも動くようフォールバック） */
export function uuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  const b = crypto.getRandomValues(new Uint8Array(16))
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = [...b].map((x) => x.toString(16).padStart(2, '0')).join('')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

export function nowIso(): string {
  return new Date().toISOString()
}

/** ローカル日付の YYYY-MM-DD */
export function today(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** YYYY-MM-DD 同士の日数差（to - from） */
export function daysBetween(from: string, to: string): number {
  const [y1, m1, d1] = from.split('-').map(Number)
  const [y2, m2, d2] = to.split('-').map(Number)
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000)
}

/** YYYY-MM-DD → 2026/12/03 */
export function fmtDate(s?: string): string {
  return s ? s.replaceAll('-', '/') : '—'
}

/** 混生ケージの複数種名は「、」区切りの1文字列で保存する（JSON互換を保つため） */
export const SPECIES_SEPARATOR = '、'

export function splitSpecies(s: string | undefined): string[] {
  return (s ?? '')
    .split(/[、,，]/)
    .map((x) => x.trim())
    .filter(Boolean)
}

export function joinSpecies(list: string[]): string {
  return [...new Set(list.map((x) => x.trim()).filter(Boolean))].join(SPECIES_SEPARATOR)
}

/** 空文字を undefined に */
export function blankToUndef(s: string | undefined): string | undefined {
  const t = s?.trim()
  return t ? t : undefined
}
