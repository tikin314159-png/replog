import type { ArchiveReason, EventType, LogRecord, PairingStatus, Sex, Target, TargetType } from '../types'

export const TYPE_LABEL: Record<TargetType, string> = {
  individual: '単独個体',
  group: '複数ケージ',
}

export const SEX_LABEL: Record<Sex, string> = {
  male: '♂ オス',
  female: '♀ メス',
  unknown: '不明',
}

export const ARCHIVE_REASON_LABEL: Record<ArchiveReason, string> = {
  death: '死亡',
  transfer: '譲渡・販売',
  other: 'その他',
}

export const EVENT_LABEL: Record<EventType, string> = {
  feeding: '給餌',
  weight: '体重',
  pairing: 'ペアリング',
  egg_laying: '産卵',
  hatching: '孵化',
  temperature: '温度',
  other: 'その他',
}

export const EVENT_ICON: Record<EventType, string> = {
  feeding: '🦗',
  weight: '⚖️',
  pairing: '💞',
  egg_laying: '🥚',
  hatching: '🐣',
  temperature: '🌡️',
  other: '📝',
}

export const EVENT_COLOR: Record<EventType, string> = {
  feeding: 'bg-amber-100 text-amber-900',
  weight: 'bg-sky-100 text-sky-900',
  pairing: 'bg-pink-100 text-pink-900',
  egg_laying: 'bg-yellow-100 text-yellow-900',
  hatching: 'bg-lime-100 text-lime-900',
  temperature: 'bg-orange-100 text-orange-900',
  other: 'bg-stone-200 text-stone-800',
}

export const PAIRING_STATUS_LABEL: Record<PairingStatus, string> = {
  cohabitation: '同居開始',
  mating: '交尾確認',
  separated: '分離',
}

/** タイムライン表示用の1行要約 */
export function summarizeRecord(r: LogRecord, targetsById: Map<string, Target>): string {
  switch (r.eventType) {
    case 'feeding':
      return r.items.map((i) => `${i.preyName} ×${i.quantity}`).join('、')
    case 'weight':
      return `${r.weightGrams} g`
    case 'pairing': {
      const partner = r.partnerTargetId ? targetsById.get(r.partnerTargetId)?.name ?? '（削除済み）' : null
      return PAIRING_STATUS_LABEL[r.status] + (partner ? `（相手: ${partner}）` : '')
    }
    case 'egg_laying':
      return `有精卵 ${r.fertileEggs} / 無精卵 ${r.infertileEggs}` + (r.storageMemo ? `｜${r.storageMemo}` : '')
    case 'hatching':
      return `${r.hatchedCount} 頭孵化`
    case 'temperature':
      return `${r.tempCelsius} ℃` + (r.memo ? `｜${r.memo}` : '')
    case 'other':
      return r.memo
  }
}
