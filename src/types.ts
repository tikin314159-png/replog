// ===== 管理対象（Target） =====
export type TargetType = 'individual' | 'group'
export type Sex = 'male' | 'female' | 'unknown'
export type TargetStatus = 'active' | 'archived'
export type ArchiveReason = 'death' | 'transfer' | 'other'

export interface Target {
  id: string
  type: TargetType
  name: string
  species: string
  sex: Sex
  hatchDate?: string // YYYY-MM-DD
  collectionDate?: string // YYYY-MM-DD
  origin: string
  count: number
  status: TargetStatus
  archiveReason?: ArchiveReason
  archivedAt?: string // YYYY-MM-DD
  sourceGroupId?: string
  transferredAt?: string // YYYY-MM-DD
  createdAt: string // ISO
  updatedAt: string // ISO
}

// ===== 記録イベント（Record） =====
export type EventType =
  | 'feeding'
  | 'weight'
  | 'pairing'
  | 'egg_laying'
  | 'hatching'
  | 'temperature'
  | 'other'

interface RecordBase {
  id: string
  targetId: string
  date: string // YYYY-MM-DD
  createdAt: string // ISO
  updatedAt?: string // ISO
}

export interface FeedingItem {
  preyId: string
  preyName: string
  quantity: number
}

export interface FeedingRecord extends RecordBase {
  eventType: 'feeding'
  items: FeedingItem[]
}

export interface WeightRecord extends RecordBase {
  eventType: 'weight'
  weightGrams: number
}

export type PairingStatus = 'cohabitation' | 'mating' | 'separated'

export interface PairingRecord extends RecordBase {
  eventType: 'pairing'
  status: PairingStatus
  partnerTargetId?: string
}

export interface EggLayingRecord extends RecordBase {
  eventType: 'egg_laying'
  fertileEggs: number
  infertileEggs: number
  storageMemo?: string
}

export interface HatchingRecord extends RecordBase {
  eventType: 'hatching'
  hatchedCount: number
  eggLayingRecordId?: string
}

export interface TemperatureRecord extends RecordBase {
  eventType: 'temperature'
  tempCelsius: number
  memo?: string
}

export interface OtherRecord extends RecordBase {
  eventType: 'other'
  memo: string
}

export type LogRecord =
  | FeedingRecord
  | WeightRecord
  | PairingRecord
  | EggLayingRecord
  | HatchingRecord
  | TemperatureRecord
  | OtherRecord

// ===== 設定（Settings） =====
export interface PreyPreset {
  id: string
  name: string
}

export interface Settings {
  id: 'app'
  preyPresets: PreyPreset[]
  quantityPresets: number[]
}
