import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState, type FormEvent } from 'react'
import { db } from '../db'
import { EVENT_LABEL, PAIRING_STATUS_LABEL } from '../lib/labels'
import { deleteRecord, saveRecord, useSettings } from '../lib/repo'
import { blankToUndef, daysBetween, fmtDate, today } from '../lib/util'
import type { EventType, LogRecord, PairingStatus, Target } from '../types'
import { buildPreyList, FeedingPicker, selectionToItems, type PreySelection } from './FeedingPicker'
import { Field, inputCls, PrimaryButton, SecondaryButton, Segmented, Sheet, Stepper } from './ui'

interface Props {
  target: Target
  eventType: EventType
  initial?: LogRecord
  onClose: () => void
}

/** 記録の新規作成・編集シート */
export function RecordForm({ target, eventType, initial, onClose }: Props) {
  const isEdit = !!initial
  const [date, setDate] = useState(initial?.date ?? today())
  const [error, setError] = useState<string | null>(null)

  // --- feeding ---
  const settings = useSettings()
  const initItems = initial?.eventType === 'feeding' ? initial.items : []
  const [selected, setSelected] = useState<PreySelection>(() => new Map(initItems.map((i) => [i.preyId, i.quantity])))
  const preyList = useMemo(() => buildPreyList(settings.preyPresets, initItems), [settings.preyPresets])

  // --- weight ---
  const [weight, setWeight] = useState(initial?.eventType === 'weight' ? String(initial.weightGrams) : '')

  // --- pairing ---
  const [pairStatus, setPairStatus] = useState<PairingStatus>(initial?.eventType === 'pairing' ? initial.status : 'cohabitation')
  const [partnerId, setPartnerId] = useState(initial?.eventType === 'pairing' ? initial.partnerTargetId ?? '' : '')
  const otherTargets = useLiveQuery(() => db.targets.filter((t) => t.id !== target.id).sortBy('name'), [target.id]) ?? []

  // --- egg_laying ---
  const [fertile, setFertile] = useState(initial?.eventType === 'egg_laying' ? initial.fertileEggs : 0)
  const [infertile, setInfertile] = useState(initial?.eventType === 'egg_laying' ? initial.infertileEggs : 0)
  const [storageMemo, setStorageMemo] = useState(initial?.eventType === 'egg_laying' ? initial.storageMemo ?? '' : '')

  // --- hatching ---
  const [hatched, setHatched] = useState(initial?.eventType === 'hatching' ? initial.hatchedCount : 1)
  const [eggId, setEggId] = useState(initial?.eventType === 'hatching' ? initial.eggLayingRecordId ?? '' : '')
  const eggRecords =
    useLiveQuery(
      () =>
        db.records
          .where('targetId')
          .equals(target.id)
          .filter((r) => r.eventType === 'egg_laying')
          .reverse()
          .sortBy('date'),
      [target.id],
    ) ?? []
  const selectedEgg = eggRecords.find((r) => r.id === eggId)

  // --- temperature / other ---
  const [temp, setTemp] = useState(initial?.eventType === 'temperature' ? String(initial.tempCelsius) : '')
  const [memo, setMemo] = useState(
    initial?.eventType === 'temperature' || initial?.eventType === 'other' ? initial.memo ?? '' : '',
  )


  function build(): LogRecord | string {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return '日付を入力してください'
    const base = {
      id: initial?.id ?? '',
      targetId: target.id,
      date,
      createdAt: initial?.createdAt ?? '',
    }
    switch (eventType) {
      case 'feeding': {
        const items = selectionToItems(preyList, selected)
        if (items.length === 0) return 'エサを1種類以上選択してください'
        if (items.some((i) => i.quantity <= 0)) return '数量は1以上にしてください'
        return { ...base, eventType, items }
      }
      case 'weight': {
        const w = Number(weight)
        if (!weight.trim() || !Number.isFinite(w) || w <= 0) return '体重を正しく入力してください'
        return { ...base, eventType, weightGrams: Math.round(w * 100) / 100 }
      }
      case 'pairing':
        return { ...base, eventType, status: pairStatus, partnerTargetId: partnerId || undefined }
      case 'egg_laying':
        return { ...base, eventType, fertileEggs: fertile, infertileEggs: infertile, storageMemo: blankToUndef(storageMemo) }
      case 'hatching':
        return { ...base, eventType, hatchedCount: hatched, eggLayingRecordId: eggId || undefined }
      case 'temperature': {
        const t = Number(temp)
        if (!temp.trim() || !Number.isFinite(t)) return '温度を正しく入力してください'
        return { ...base, eventType, tempCelsius: t, memo: blankToUndef(memo) }
      }
      case 'other':
        if (!memo.trim()) return 'メモを入力してください'
        return { ...base, eventType, memo: memo.trim() }
    }
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const r = build()
    if (typeof r === 'string') {
      setError(r)
      return
    }
    await saveRecord(r)
    onClose()
  }

  async function onDelete() {
    if (!initial) return
    if (!confirm('この記録を削除しますか？')) return
    await deleteRecord(initial.id)
    onClose()
  }

  return (
    <Sheet title={`${EVENT_LABEL[eventType]}を${isEdit ? '編集' : '記録'}｜${target.name}`} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-5">
        <Field label="日付">
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} required />
        </Field>

        {eventType === 'feeding' && (
          <div className="space-y-2">
            <span className="block text-sm font-medium text-stone-600">エサ（複数選択可）</span>
            <FeedingPicker preyList={preyList} quantityPresets={settings.quantityPresets} selected={selected} onChange={setSelected} />
          </div>
        )}

        {eventType === 'weight' && (
          <Field label="体重（g）" hint="小数第2位まで記録されます">
            <input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              className={`${inputCls} text-xl`}
              value={weight}
              onChange={(e) => setWeight(e.target.value)}
              autoFocus
            />
          </Field>
        )}

        {eventType === 'pairing' && (
          <>
            <Field label="状態">
              <Segmented
                value={pairStatus}
                onChange={setPairStatus}
                options={(Object.keys(PAIRING_STATUS_LABEL) as PairingStatus[]).map((v) => ({ value: v, label: PAIRING_STATUS_LABEL[v] }))}
              />
            </Field>
            <Field label="相手（任意）">
              <select className={inputCls} value={partnerId} onChange={(e) => setPartnerId(e.target.value)}>
                <option value="">— 未選択 —</option>
                {otherTargets.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}（{t.species}）{t.status === 'archived' ? ' [アーカイブ]' : ''}
                  </option>
                ))}
              </select>
            </Field>
          </>
        )}

        {eventType === 'egg_laying' && (
          <>
            <Field label="有精卵数">
              <Stepper value={fertile} onChange={setFertile} />
            </Field>
            <Field label="無精卵数">
              <Stepper value={infertile} onChange={setInfertile} />
            </Field>
            <Field label="保管場所メモ（任意）">
              <input className={inputCls} value={storageMemo} onChange={(e) => setStorageMemo(e.target.value)} />
            </Field>
          </>
        )}

        {eventType === 'hatching' && (
          <>
            <Field label="孵化頭数">
              <Stepper value={hatched} onChange={setHatched} />
            </Field>
            <Field label="関連する産卵記録（任意）">
              <select className={inputCls} value={eggId} onChange={(e) => setEggId(e.target.value)}>
                <option value="">— 未選択 —</option>
                {eggRecords.map((r) =>
                  r.eventType === 'egg_laying' ? (
                    <option key={r.id} value={r.id}>
                      {fmtDate(r.date)} 産卵（有精 {r.fertileEggs} / 無精 {r.infertileEggs}）
                    </option>
                  ) : null,
                )}
              </select>
            </Field>
            {selectedEgg && /^\d{4}-\d{2}-\d{2}$/.test(date) && (
              <p className="rounded-xl bg-lime-100 px-3 py-2 text-lime-900">
                産卵日から <b className="text-lg">{daysBetween(selectedEgg.date, date)}</b> 日で孵化
              </p>
            )}
          </>
        )}

        {eventType === 'temperature' && (
          <>
            <Field label="温度（℃）">
              <input
                type="number"
                inputMode="decimal"
                step="0.1"
                className={`${inputCls} text-xl`}
                value={temp}
                onChange={(e) => setTemp(e.target.value)}
                autoFocus
              />
            </Field>
            <Field label="メモ（任意）">
              <input className={inputCls} value={memo} onChange={(e) => setMemo(e.target.value)} />
            </Field>
          </>
        )}

        {eventType === 'other' && (
          <Field label="メモ" hint="脱皮・排泄・メンテナンスなど">
            <textarea className={`${inputCls} min-h-28`} value={memo} onChange={(e) => setMemo(e.target.value)} autoFocus />
          </Field>
        )}

        {error && <p className="rounded-xl bg-red-100 px-3 py-2 font-medium text-red-800">{error}</p>}

        <div className="flex gap-2 pt-2">
          {isEdit && (
            <SecondaryButton type="button" onClick={onDelete} className="border-red-300! text-red-700!">
              削除
            </SecondaryButton>
          )}
          <PrimaryButton type="submit" className="flex-1">
            保存
          </PrimaryButton>
        </div>
      </form>
    </Sheet>
  )
}
