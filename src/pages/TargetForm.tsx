import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Page } from '../components/Layout'
import { Field, inputCls, PrimaryButton, Segmented, Stepper } from '../components/ui'
import { db } from '../db'
import { SEX_LABEL, TYPE_LABEL } from '../lib/labels'
import { createTarget, updateTarget } from '../lib/repo'
import { blankToUndef } from '../lib/util'
import type { Sex, TargetType } from '../types'

/** 対象の新規登録 / 編集 */
export function TargetForm() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const isEdit = !!id

  const existing = useLiveQuery(() => (id ? db.targets.get(id) : undefined), [id])
  const speciesList = useLiveQuery(async () => [...new Set((await db.targets.toArray()).map((t) => t.species).filter(Boolean))].sort(), []) ?? []

  const [type, setType] = useState<TargetType>(params.get('type') === 'group' ? 'group' : 'individual')
  const [name, setName] = useState('')
  const [species, setSpecies] = useState('')
  const [sex, setSex] = useState<Sex>('unknown')
  const [hatchDate, setHatchDate] = useState('')
  const [collectionDate, setCollectionDate] = useState('')
  const [origin, setOrigin] = useState('')
  const [count, setCount] = useState(2)
  const [loaded, setLoaded] = useState(!isEdit)

  useEffect(() => {
    if (existing && !loaded) {
      setType(existing.type)
      setName(existing.name)
      setSpecies(existing.species)
      setSex(existing.sex)
      setHatchDate(existing.hatchDate ?? '')
      setCollectionDate(existing.collectionDate ?? '')
      setOrigin(existing.origin)
      setCount(existing.count)
      setLoaded(true)
    }
  }, [existing, loaded])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) return
    const data = {
      type,
      name: name.trim(),
      species: species.trim(),
      sex: type === 'group' ? ('unknown' as Sex) : sex,
      hatchDate: blankToUndef(hatchDate),
      collectionDate: blankToUndef(collectionDate),
      origin: origin.trim(),
      count: type === 'group' ? count : 1,
    }
    if (isEdit && existing) {
      await updateTarget(existing.id, data)
      navigate(-1)
    } else {
      const newId = await createTarget(data)
      navigate(`/targets/${newId}`, { replace: true })
    }
  }

  if (isEdit && !loaded) return <Page title="読み込み中…" back>{null}</Page>

  return (
    <Page title={isEdit ? `${name || '対象'}を編集` : `${TYPE_LABEL[type]}を登録`} back>
      <form onSubmit={onSubmit} className="space-y-5 rounded-2xl bg-white p-4 shadow-sm">
        {!isEdit && (
          <Field label="種別">
            <Segmented value={type} onChange={setType} options={[{ value: 'individual', label: '単独個体' }, { value: 'group', label: '複数ケージ' }]} />
          </Field>
        )}
        <Field label="管理名 *">
          <input
            className={inputCls}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={type === 'group' ? '例：幼体ケージA' : '例：ニホンカナヘビ01'}
            required
          />
        </Field>
        <Field label="種名">
          <input className={inputCls} value={species} onChange={(e) => setSpecies(e.target.value)} list="species-list" placeholder="例：ニホンカナヘビ" />
          <datalist id="species-list">
            {speciesList.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </Field>
        {type === 'individual' ? (
          <Field label="性別">
            <Segmented value={sex} onChange={setSex} options={(['male', 'female', 'unknown'] as Sex[]).map((v) => ({ value: v, label: SEX_LABEL[v] }))} />
          </Field>
        ) : (
          <Field label="収容頭数">
            <Stepper value={count} onChange={setCount} />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="孵化日（任意）">
            <input type="date" className={inputCls} value={hatchDate} onChange={(e) => setHatchDate(e.target.value)} />
          </Field>
          <Field label="採集日（任意）">
            <input type="date" className={inputCls} value={collectionDate} onChange={(e) => setCollectionDate(e.target.value)} />
          </Field>
        </div>
        <Field label="由来" hint="WC / CB、親個体、産地メモなど">
          <textarea className={`${inputCls} min-h-20`} value={origin} onChange={(e) => setOrigin(e.target.value)} />
        </Field>
        <PrimaryButton type="submit" className="w-full" disabled={!name.trim()}>
          {isEdit ? '保存' : '登録'}
        </PrimaryButton>
      </form>
    </Page>
  )
}
