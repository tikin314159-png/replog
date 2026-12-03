import { useState } from 'react'
import { copyText, downloadBlob, fileStamp, safeFileName, toCsvBlob, toMarkdown, type Table } from '../lib/export'
import { SecondaryButton } from './ui'

/** 表プレビュー＋Markdownコピー／CSVダウンロード */
export function TableExport({ title, table, fileBase }: { title: string; table: Table; fileBase: string }) {
  const [copied, setCopied] = useState(false)

  async function onCopy() {
    const ok = await copyText(toMarkdown(table))
    if (ok) {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } else {
      alert('コピーに失敗しました')
    }
  }

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-bold text-stone-700">
        {title}（{table.rows.length}件）
      </h3>
      <div className="max-h-60 overflow-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-sm">
          <thead className="sticky top-0 bg-stone-100">
            <tr>
              {table.headers.map((h) => (
                <th key={h} className="px-2 py-1.5 text-left font-semibold whitespace-nowrap text-stone-600">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r, i) => (
              <tr key={i} className="border-t border-stone-100">
                {r.map((c, j) => (
                  <td key={j} className={`px-2 py-1.5 ${typeof c === 'number' ? 'text-right tabular-nums' : ''}`}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <SecondaryButton type="button" onClick={onCopy}>
          {copied ? '✅ コピーしました' : '📋 Markdownコピー'}
        </SecondaryButton>
        <SecondaryButton type="button" onClick={() => downloadBlob(toCsvBlob(table), `${safeFileName(fileBase)}-${fileStamp()}.csv`)}>
          ⬇️ CSVダウンロード
        </SecondaryButton>
      </div>
    </div>
  )
}
