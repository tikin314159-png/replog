import { useLiveQuery } from 'dexie-react-hooks'
import { useRef, useState } from 'react'
import { Page } from '../components/Layout'
import { PrimaryButton, SecondaryButton } from '../components/ui'
import { db } from '../db'
import { downloadBlob, fileStamp } from '../lib/export'
import { buildExport, importReplace, latestLocalTimestamp, restoreBackup, validateImport, type ExportData } from '../lib/sync'

const fmtDateTime = (iso?: string) => (iso ? new Date(iso).toLocaleString('ja-JP', { dateStyle: 'medium', timeStyle: 'short' }) : '—')

type Pending = { data: ExportData; fileName: string; localLatest?: string; isOlder: boolean }

export function DataPage() {
  const local = useLiveQuery(async () => ({
    targets: await db.targets.count(),
    records: await db.records.count(),
    latest: await latestLocalTimestamp(),
    persisted: (await navigator.storage?.persisted?.()) ?? false,
  }))
  const backup = useLiveQuery(() => db.backups.get('pre-import'))

  const fileRef = useRef<HTMLInputElement>(null)
  const [errors, setErrors] = useState<string[] | null>(null)
  const [pending, setPending] = useState<Pending | null>(null)
  const [olderAck, setOlderAck] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onExport() {
    const data = await buildExport()
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `reptile-log-${fileStamp()}.json`)
    setMessage(`書き出しました（対象 ${data.targets.length} / 記録 ${data.records.length}）`)
  }

  async function onFile(file: File) {
    setErrors(null)
    setPending(null)
    setMessage(null)
    setOlderAck(false)
    const result = validateImport(await file.text())
    if (!result.ok) {
      setErrors(result.errors)
      return
    }
    const localLatest = await latestLocalTimestamp()
    const isOlder = !!localLatest && Date.parse(result.data.exportedAt) < Date.parse(localLatest)
    setPending({ data: result.data, fileName: file.name, localLatest, isOlder })
  }

  async function onImport() {
    if (!pending) return
    setBusy(true)
    try {
      await importReplace(pending.data)
      setMessage(`読み込みました（対象 ${pending.data.targets.length} / 記録 ${pending.data.records.length}）。元のデータはバックアップに保存済みです。`)
      setPending(null)
    } catch (e) {
      setErrors([`読み込みに失敗しました: ${e instanceof Error ? e.message : e}（端末内データは変更されていません）`])
    } finally {
      setBusy(false)
    }
  }

  async function onRestore() {
    if (!backup) return
    if (!confirm(`${fmtDateTime(backup.savedAt)} 時点（インポート直前）の状態に戻します。現在のデータは上書きされます。よろしいですか？`)) return
    setBusy(true)
    const ok = await restoreBackup()
    setBusy(false)
    setMessage(ok ? '直前の状態に戻しました' : 'バックアップが見つかりません')
  }

  return (
    <Page title="データ管理">
      <div className="space-y-4">
        {message && <div className="rounded-xl bg-green-100 px-4 py-3 font-medium text-green-900">✅ {message}</div>}

        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-2 text-base font-bold">この端末のデータ</h2>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
            <dt className="text-stone-500">対象数</dt>
            <dd>{local?.targets ?? '…'}</dd>
            <dt className="text-stone-500">記録数</dt>
            <dd>{local?.records ?? '…'}</dd>
            <dt className="text-stone-500">最終更新</dt>
            <dd>{fmtDateTime(local?.latest)}</dd>
            <dt className="text-stone-500">保存領域</dt>
            <dd>{local === undefined ? '…' : local.persisted ? '🔒 永続化済み' : '⚠️ 一時（容量不足時に削除される可能性あり）'}</dd>
          </dl>
          {local && !local.persisted && (
            <p className="mt-2 text-xs text-stone-500">ホーム画面に追加して使うと永続化されやすくなります。定期的にJSONを書き出してバックアップしてください。</p>
          )}
        </section>

        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-1 text-base font-bold">エクスポート（書き出し）</h2>
          <p className="mb-3 text-sm text-stone-500">全データをJSONファイルに保存します。PCへの受け渡しやバックアップに。</p>
          <PrimaryButton type="button" onClick={onExport} className="w-full">
            ⬇️ JSONを書き出す
          </PrimaryButton>
        </section>

        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-1 text-base font-bold">インポート（全件差し替え）</h2>
          <p className="mb-3 text-sm text-stone-500">
            JSONファイルの内容で<b>この端末のデータを全て置き換えます</b>。実行直前の状態は自動でバックアップされます。
          </p>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onFile(f)
              e.target.value = ''
            }}
          />
          <SecondaryButton type="button" onClick={() => fileRef.current?.click()} className="w-full">
            📂 JSONファイルを選択
          </SecondaryButton>

          {errors && (
            <div className="mt-3 rounded-xl bg-red-100 px-4 py-3 text-sm text-red-900">
              <div className="mb-1 font-bold">読み込みを中断しました</div>
              <ul className="list-disc space-y-0.5 pl-5">
                {errors.map((e, i) => (
                  <li key={i}>{e}</li>
                ))}
              </ul>
            </div>
          )}

          {pending && (
            <div className="mt-3 space-y-3">
              {pending.isOlder && (
                <div className="rounded-xl border-2 border-red-600 bg-red-50 px-4 py-3 text-red-900">
                  <div className="text-lg font-bold">⚠️ 古いデータです</div>
                  <p className="mt-1 text-sm">
                    このファイルの書き出し日時（{fmtDateTime(pending.data.exportedAt)}）は、この端末の最終更新（{fmtDateTime(pending.localLatest)}
                    ）より<b>古い</b>です。読み込むと、それ以降に入力した記録が失われます。
                  </p>
                  <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-2 font-semibold">
                    <input type="checkbox" className="h-5 w-5 accent-red-700" checked={olderAck} onChange={(e) => setOlderAck(e.target.checked)} />
                    理解した上で読み込む
                  </label>
                </div>
              )}
              <div className="rounded-xl bg-stone-100 px-4 py-3 text-sm">
                <div className="mb-1 font-bold">読み込み内容の確認</div>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                  <dt className="text-stone-500">ファイル</dt>
                  <dd className="break-all">{pending.fileName}</dd>
                  <dt className="text-stone-500">書き出し日時</dt>
                  <dd>{fmtDateTime(pending.data.exportedAt)}</dd>
                  <dt className="text-stone-500">対象数</dt>
                  <dd>
                    {pending.data.targets.length}（現在 {local?.targets ?? '…'}）
                  </dd>
                  <dt className="text-stone-500">記録数</dt>
                  <dd>
                    {pending.data.records.length}（現在 {local?.records ?? '…'}）
                  </dd>
                </dl>
              </div>
              <div className="flex gap-2">
                <SecondaryButton type="button" onClick={() => setPending(null)}>
                  やめる
                </SecondaryButton>
                <PrimaryButton
                  type="button"
                  onClick={onImport}
                  disabled={busy || (pending.isOlder && !olderAck)}
                  className={`flex-1 ${pending.isOlder ? 'bg-red-700! active:bg-red-800!' : ''}`}
                >
                  差し替えを実行
                </PrimaryButton>
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl bg-white p-4 shadow-sm">
          <h2 className="mb-1 text-base font-bold">直前の状態に戻す</h2>
          {backup ? (
            <>
              <p className="mb-3 text-sm text-stone-500">
                最後のインポート直前（{fmtDateTime(backup.savedAt)}）の状態：対象 {backup.targets.length} / 記録 {backup.records.length}
              </p>
              <SecondaryButton type="button" onClick={onRestore} disabled={busy} className="w-full">
                ↩️ 直前の状態に戻す
              </SecondaryButton>
            </>
          ) : (
            <p className="text-sm text-stone-500">インポートを実行すると、ここから直前の状態に戻せるようになります。</p>
          )}
        </section>
      </div>
    </Page>
  )
}
