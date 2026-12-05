import { lazy, Suspense, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Page } from '../components/Layout'
import { RecordForm } from '../components/RecordForm'
import { EVENT_ORDER, RecordHistory, useTargetHistory, type HistoryFilter } from '../components/RecordHistory'
import { Field, inputCls, PrimaryButton, SecondaryButton, Segmented, Sheet } from '../components/ui'
import { ARCHIVE_REASON_LABEL, EVENT_COLOR, EVENT_ICON, EVENT_LABEL, SEX_LABEL, TYPE_LABEL } from '../lib/labels'
import { archiveTarget, deleteTarget, splitFromGroup, unarchiveTarget } from '../lib/repo'
import { blankToUndef, daysBetween, fmtDate, splitSpecies, today } from '../lib/util'
import type { ArchiveReason, EventType, LogRecord, Sex, Target, WeightRecord } from '../types'
// Recharts は重いので詳細画面で必要になった時だけ読み込む
const GrowthChart = lazy(() => import('../components/GrowthChart').then((m) => ({ default: m.GrowthChart })))
import { TableExport } from '../components/TableExport'
import { breedingTable, isBreeding, weightTable } from '../lib/export'

/** 詳細画面に表示する履歴の最大件数（それ以上は全履歴ページで） */
const HISTORY_LIMIT = 10

type Editing = { eventType: EventType; record?: LogRecord } | null

export function TargetDetail() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [editing, setEditing] = useState<Editing>(null)
  const [archiving, setArchiving] = useState(false)

  const { target, records, sourceRecords, targetsById } = useTargetHistory(id)
  const [splitting, setSplitting] = useState(false)
  const [filter, setFilter] = useState<HistoryFilter>('all')

  // ケージ：このケージから切り離した個体
  const children = [...targetsById.values()].filter((t) => t.sourceGroupId === id).sort((a, b) => (a.transferredAt ?? '').localeCompare(b.transferredAt ?? ''))

  if (target === null) {
    return (
      <Page title="見つかりません" back>
        <p className="py-12 text-center text-stone-500">この対象は存在しません</p>
      </Page>
    )
  }
  if (!target) return <Page title="読み込み中…" back>{null}</Page>

  const archived = target.status === 'archived'
  const sourceGroup = target.sourceGroupId ? targetsById.get(target.sourceGroupId) : undefined
  const weights = (records ?? []).filter((r): r is WeightRecord => r.eventType === 'weight')
  const breedingCount = (records ?? []).filter(isBreeding).length
  // PC幅ではグラフ・表を最初から展開
  const wide = typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches

  async function onDelete() {
    if (!confirm(`「${target!.name}」と全ての記録（${records?.length ?? 0}件）を完全に削除します。元に戻せません。よろしいですか？`)) return
    await deleteTarget(target!.id)
    navigate('/', { replace: true })
  }

  return (
    <Page
      title={target.name}
      back
      actions={
        <Link to={`/targets/${target.id}/edit`} className="rounded-lg bg-green-900/50 px-3 py-2 text-sm font-semibold active:bg-green-900">
          編集
        </Link>
      }
    >
      {archived && (
        <div className="mb-3 rounded-xl bg-stone-700 px-4 py-3 text-white">
          アーカイブ済み：{ARCHIVE_REASON_LABEL[target.archiveReason ?? 'other']}（{fmtDate(target.archivedAt)}）
        </div>
      )}

      {target.sourceGroupId && (
        <div className="mb-3 rounded-xl bg-violet-100 px-4 py-3 text-violet-950">
          <div>
            🔗 移行元ケージ：
            {sourceGroup ? (
              <Link to={`/targets/${sourceGroup.id}`} className="font-bold underline">
                {sourceGroup.name}
              </Link>
            ) : (
              <span className="text-stone-500">（削除済み）</span>
            )}
          </div>
          <div className="text-sm">切り離し日：{fmtDate(target.transferredAt)}</div>
        </div>
      )}

      <InfoCard target={target} />

      {target.type === 'group' && (
        <section className="mt-3 rounded-2xl bg-white p-4 shadow-sm">
          {!archived && (
            <SecondaryButton type="button" className="w-full" onClick={() => setSplitting(true)}>
              ✂️ 個体を切り離して単独管理へ
            </SecondaryButton>
          )}
          {children.length > 0 && (
            <div className={archived ? '' : 'mt-3'}>
              <h3 className="mb-1 text-sm font-bold text-stone-600">切り離した個体（{children.length}）</h3>
              <ul className="space-y-1">
                {children.map((c) => (
                  <li key={c.id}>
                    <Link to={`/targets/${c.id}`} className="flex items-baseline gap-2 rounded-lg px-2 py-2 active:bg-stone-100">
                      <span className="font-semibold text-green-800 underline">{c.name}</span>
                      <span className="text-sm text-stone-500">{fmtDate(c.transferredAt)}</span>
                      {c.status === 'archived' && <span className="text-xs text-stone-500">[アーカイブ]</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* 記録ボタン */}
      <section className="mt-4">
        <h2 className="mb-2 text-sm font-bold text-stone-600">記録する</h2>
        <div className="grid grid-cols-4 gap-2">
          {EVENT_ORDER.map((et) => (
            <button
              key={et}
              type="button"
              onClick={() => setEditing({ eventType: et })}
              className={`flex min-h-18 flex-col items-center justify-center gap-1 rounded-xl text-sm font-semibold shadow-sm active:brightness-95 ${EVENT_COLOR[et]}`}
            >
              <span className="text-2xl">{EVENT_ICON[et]}</span>
              {EVENT_LABEL[et]}
            </button>
          ))}
        </div>
      </section>

      {/* 成長グラフ・ブログ用出力 */}
      {(weights.length > 0 || breedingCount > 0) && (
        <section className="mt-6 space-y-2">
          {weights.length > 0 && (
            <details className="group rounded-2xl bg-stone-50 shadow-sm ring-1 ring-stone-200" open={wide}>
              <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 font-bold text-stone-700">
                📈 成長グラフ（体重 {weights.length}件）<span className="ml-auto text-stone-400 group-open:rotate-90">›</span>
              </summary>
              <div className="px-3 pb-3">
                <Suspense fallback={<p className="py-8 text-center text-stone-500">グラフを読み込み中…</p>}>
                  <GrowthChart target={target} weights={weights} />
                </Suspense>
              </div>
            </details>
          )}
          <details className="group rounded-2xl bg-stone-50 shadow-sm ring-1 ring-stone-200" open={wide}>
            <summary className="flex min-h-12 cursor-pointer list-none items-center px-4 font-bold text-stone-700">
              📝 ブログ用 表データ出力<span className="ml-auto text-stone-400 group-open:rotate-90">›</span>
            </summary>
            <div className="space-y-5 px-3 pb-3">
              {weights.length > 0 && <TableExport title="体重推移" table={weightTable(target, weights)} fileBase={`${target.name}-weight`} />}
              {breedingCount > 0 && (
                <TableExport title="繁殖履歴" table={breedingTable(records ?? [], targetsById)} fileBase={`${target.name}-breeding`} />
              )}
            </div>
          </details>
        </section>
      )}

      {/* タイムライン */}
      <section className="mt-6">
        <h2 className="mb-2 text-sm font-bold text-stone-600">履歴（新しい順・最大{HISTORY_LIMIT}件）</h2>
        <RecordHistory
          target={target}
          records={records ?? []}
          sourceRecords={sourceRecords}
          targetsById={targetsById}
          filter={filter}
          onFilterChange={setFilter}
          onEdit={(r) => setEditing({ eventType: r.eventType, record: r })}
          limit={HISTORY_LIMIT}
        />
      </section>

      {/* アーカイブ・削除 */}
      <section className="mt-8 space-y-2 border-t border-stone-300 pt-4">
        {archived ? (
          <SecondaryButton type="button" className="w-full" onClick={() => unarchiveTarget(target.id)}>
            飼育中に戻す
          </SecondaryButton>
        ) : (
          <SecondaryButton type="button" className="w-full" onClick={() => setArchiving(true)}>
            🗃️ アーカイブへ移行
          </SecondaryButton>
        )}
        <button type="button" onClick={onDelete} className="w-full py-3 text-sm text-red-700 underline">
          この対象を完全に削除
        </button>
      </section>

      {editing && <RecordForm target={target} eventType={editing.eventType} initial={editing.record} onClose={() => setEditing(null)} />}
      {archiving && <ArchiveSheet target={target} onClose={() => setArchiving(false)} />}
      {splitting && (
        <SplitSheet
          group={target}
          childCount={children.length}
          onClose={() => setSplitting(false)}
          onDone={(newId) => {
            setSplitting(false)
            navigate(`/targets/${newId}`)
          }}
        />
      )}
    </Page>
  )
}

function InfoCard({ target }: { target: Target }) {
  const rows: [string, string][] = [
    ['種別', TYPE_LABEL[target.type]],
    ['種名', target.species || '—'],
    target.type === 'group' ? ['収容頭数', `${target.count}頭`] : ['性別', SEX_LABEL[target.sex]],
    ['孵化日', target.hatchDate ? `${fmtDate(target.hatchDate)}（${daysBetween(target.hatchDate, today())}日齢）` : '—'],
    ['採集日', fmtDate(target.collectionDate)],
    ['由来', target.origin || '—'],
  ]
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-2xl bg-white p-4 shadow-sm">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-sm text-stone-500">{k}</dt>
          <dd className="break-words whitespace-pre-wrap">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function ArchiveSheet({ target, onClose }: { target: Target; onClose: () => void }) {
  const [reason, setReason] = useState<ArchiveReason>('death')
  const [date, setDate] = useState(today())
  return (
    <Sheet title="アーカイブへ移行" onClose={onClose}>
      <div className="space-y-5">
        <p className="text-stone-600">「{target.name}」を飼育中一覧から外します。記録は残ります。</p>
        <Field label="理由">
          <Segmented
            value={reason}
            onChange={setReason}
            options={(Object.keys(ARCHIVE_REASON_LABEL) as ArchiveReason[]).map((v) => ({ value: v, label: ARCHIVE_REASON_LABEL[v] }))}
          />
        </Field>
        <Field label="日付">
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <PrimaryButton
          type="button"
          className="w-full"
          disabled={!date}
          onClick={async () => {
            await archiveTarget(target.id, reason, date)
            onClose()
          }}
        >
          アーカイブする
        </PrimaryButton>
      </div>
    </Sheet>
  )
}

function SplitSheet({ group, childCount, onClose, onDone }: { group: Target; childCount: number; onClose: () => void; onDone: (id: string) => void }) {
  const [name, setName] = useState(`${group.name}-${String(childCount + 1).padStart(2, '0')}`)
  // 混生ケージなら最初の種を初期値にし、下のボタンで選び直せるようにする
  const groupSpecies = splitSpecies(group.species)
  const [species, setSpecies] = useState(groupSpecies[0] ?? '')
  const [sex, setSex] = useState<Sex>('unknown')
  const [hatchDate, setHatchDate] = useState(group.hatchDate ?? '')
  const [collectionDate, setCollectionDate] = useState(group.collectionDate ?? '')
  const [origin, setOrigin] = useState(group.origin)
  const [date, setDate] = useState(today())
  const [saving, setSaving] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim() || !date) return
    setSaving(true)
    const id = await splitFromGroup(
      group.id,
      {
        name: name.trim(),
        species: species.trim(),
        sex,
        hatchDate: blankToUndef(hatchDate),
        collectionDate: blankToUndef(collectionDate),
        origin: origin.trim(),
      },
      date,
    )
    onDone(id)
  }

  return (
    <Sheet title="個体を切り離す" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <p className="rounded-xl bg-violet-100 px-3 py-2 text-sm text-violet-950">
          「{group.name}」から1頭を単独個体として登録します。ケージの頭数は {group.count} → {Math.max(0, group.count - 1)} 頭になります。
        </p>
        <Field label="切り離し日">
          <input type="date" className={inputCls} value={date} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <Field label="管理名 *">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>
        <div>
          <span className="mb-1 block text-sm font-medium text-stone-600">種名</span>
          {groupSpecies.length > 1 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {groupSpecies.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSpecies(s)}
                  className={`min-h-11 rounded-xl px-3 text-base font-medium ${
                    species === s ? 'bg-green-700 text-white' : 'bg-white text-stone-700 ring-1 ring-stone-300 active:bg-stone-100'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          <input className={inputCls} value={species} onChange={(e) => setSpecies(e.target.value)} aria-label="種名" />
        </div>
        <Field label="性別">
          <Segmented value={sex} onChange={setSex} options={(['male', 'female', 'unknown'] as Sex[]).map((v) => ({ value: v, label: SEX_LABEL[v] }))} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="孵化日">
            <input type="date" className={inputCls} value={hatchDate} onChange={(e) => setHatchDate(e.target.value)} />
          </Field>
          <Field label="採集日">
            <input type="date" className={inputCls} value={collectionDate} onChange={(e) => setCollectionDate(e.target.value)} />
          </Field>
        </div>
        <Field label="由来">
          <textarea className={`${inputCls} min-h-16`} value={origin} onChange={(e) => setOrigin(e.target.value)} />
        </Field>
        <PrimaryButton type="submit" className="w-full" disabled={saving || !name.trim()}>
          切り離して登録
        </PrimaryButton>
      </form>
    </Sheet>
  )
}
