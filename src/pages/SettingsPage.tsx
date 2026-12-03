import { useState } from 'react'
import { Page } from '../components/Layout'
import { inputCls, PrimaryButton } from '../components/ui'
import { db, DEFAULT_SETTINGS } from '../db'
import { useSettings } from '../lib/repo'
import { uuid } from '../lib/util'
import type { PreyPreset, Settings } from '../types'

async function saveSettings(s: Settings, patch: Partial<Settings>) {
  await db.settings.put({ ...s, ...patch, id: 'app' })
}

export function SettingsPage() {
  const settings = useSettings()
  return (
    <Page title="設定">
      <div className="space-y-6">
        <PreySection settings={settings} />
        <QuantitySection settings={settings} />
      </div>
    </Page>
  )
}

// ===== エサ種類プリセット =====
function PreySection({ settings }: { settings: Settings }) {
  const [newName, setNewName] = useState('')
  const list = settings.preyPresets
  const save = (preyPresets: PreyPreset[]) => saveSettings(settings, { preyPresets })

  function add() {
    const name = newName.trim()
    if (!name) return
    save([...list, { id: uuid(), name }])
    setNewName('')
  }
  function move(i: number, d: -1 | 1) {
    const j = i + d
    if (j < 0 || j >= list.length) return
    const next = [...list]
    ;[next[i], next[j]] = [next[j], next[i]]
    save(next)
  }
  function remove(p: PreyPreset) {
    if (!confirm(`「${p.name}」を削除しますか？\n（過去の給餌記録のエサ名はそのまま残ります）`)) return
    save(list.filter((x) => x.id !== p.id))
  }
  function rename(id: string, name: string) {
    save(list.map((x) => (x.id === id ? { ...x, name } : x)))
  }

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="mb-1 text-base font-bold">エサ種類プリセット</h2>
      <p className="mb-3 text-xs text-stone-500">名前をタップして編集。↑↓で並び替え（給餌画面の表示順）。</p>
      <ul className="space-y-2">
        {list.map((p, i) => (
          <PreyRow
            key={`${p.id}:${p.name}`}
            preset={p}
            isFirst={i === 0}
            isLast={i === list.length - 1}
            onRename={(name) => rename(p.id, name)}
            onUp={() => move(i, -1)}
            onDown={() => move(i, 1)}
            onDelete={() => remove(p)}
          />
        ))}
      </ul>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input className={inputCls} value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="新しいエサ（例：ミルワーム）" />
        <PrimaryButton type="submit" disabled={!newName.trim()} className="shrink-0">
          追加
        </PrimaryButton>
      </form>
      <ResetButton onReset={() => save(DEFAULT_SETTINGS.preyPresets)} label="エサ種類" />
    </section>
  )
}

function PreyRow({
  preset,
  isFirst,
  isLast,
  onRename,
  onUp,
  onDown,
  onDelete,
}: {
  preset: PreyPreset
  isFirst: boolean
  isLast: boolean
  onRename: (name: string) => void
  onUp: () => void
  onDown: () => void
  onDelete: () => void
}) {
  const [name, setName] = useState(preset.name)
  const commit = () => {
    const n = name.trim()
    if (!n) setName(preset.name)
    else if (n !== preset.name) onRename(n)
  }
  const iconBtn = 'h-11 w-11 shrink-0 rounded-lg bg-stone-100 text-lg text-stone-700 active:bg-stone-200 disabled:opacity-30'
  return (
    <li className="flex items-center gap-1.5">
      <input
        className={`${inputCls} py-2`}
        value={name}
        onChange={(e) => setName(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => e.key === 'Enter' && (e.currentTarget as HTMLInputElement).blur()}
        aria-label="エサ名"
      />
      <button type="button" className={iconBtn} onClick={onUp} disabled={isFirst} aria-label="上へ">
        ↑
      </button>
      <button type="button" className={iconBtn} onClick={onDown} disabled={isLast} aria-label="下へ">
        ↓
      </button>
      <button type="button" className={`${iconBtn} text-red-700`} onClick={onDelete} aria-label="削除">
        🗑
      </button>
    </li>
  )
}

// ===== 数量プリセット =====
function QuantitySection({ settings }: { settings: Settings }) {
  const [input, setInput] = useState('')
  const list = settings.quantityPresets
  const save = (quantityPresets: number[]) => saveSettings(settings, { quantityPresets: [...new Set(quantityPresets)].sort((a, b) => a - b) })
  const n = parseInt(input, 10)
  const valid = Number.isInteger(n) && n > 0 && !list.includes(n)

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <h2 className="mb-1 text-base font-bold">数量プリセット</h2>
      <p className="mb-3 text-xs text-stone-500">給餌画面に並ぶ数量ボタン。× で削除（自動で昇順に並びます）。</p>
      <div className="flex flex-wrap gap-2">
        {list.map((q) => (
          <span key={q} className="flex h-11 items-center gap-1 rounded-lg bg-stone-100 pl-3 text-base font-semibold">
            {q}
            <button type="button" onClick={() => save(list.filter((x) => x !== q))} className="h-11 w-9 text-stone-500 active:text-red-700" aria-label={`${q}を削除`}>
              ×
            </button>
          </span>
        ))}
        {list.length === 0 && <span className="text-sm text-stone-500">未設定（±ボタンのみで入力）</span>}
      </div>
      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!valid) return
          save([...list, n])
          setInput('')
        }}
      >
        <input type="number" inputMode="numeric" min={1} className={inputCls} value={input} onChange={(e) => setInput(e.target.value)} placeholder="数量（例：25）" />
        <PrimaryButton type="submit" disabled={!valid} className="shrink-0">
          追加
        </PrimaryButton>
      </form>
      <ResetButton onReset={() => save(DEFAULT_SETTINGS.quantityPresets)} label="数量" />
    </section>
  )
}

function ResetButton({ onReset, label }: { onReset: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={() => confirm(`${label}プリセットを初期値に戻しますか？`) && onReset()}
      className="mt-3 text-sm text-stone-500 underline"
    >
      初期値に戻す
    </button>
  )
}
