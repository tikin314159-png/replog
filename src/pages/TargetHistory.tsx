import { useState } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { Page } from '../components/Layout'
import { RecordForm } from '../components/RecordForm'
import { parseFilter, RecordHistory, useTargetHistory, type HistoryFilter } from '../components/RecordHistory'
import type { LogRecord } from '../types'

/** 全履歴（項目別に絞り込み可・件数制限なし） */
export function TargetHistory() {
  const { id = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const filter = parseFilter(params.get('type'))
  const setFilter = (f: HistoryFilter) => setParams(f === 'all' ? {} : { type: f }, { replace: true })
  const [editing, setEditing] = useState<LogRecord | null>(null)

  const { target, records, sourceRecords, targetsById } = useTargetHistory(id)

  if (target === null) {
    return (
      <Page title="見つかりません" back>
        <p className="py-12 text-center text-stone-500">この対象は存在しません</p>
      </Page>
    )
  }
  if (!target || !records) return <Page title="読み込み中…" back>{null}</Page>

  return (
    <Page title={`${target.name} の全履歴`} back>
      <RecordHistory
        target={target}
        records={records}
        sourceRecords={sourceRecords}
        targetsById={targetsById}
        filter={filter}
        onFilterChange={setFilter}
        onEdit={setEditing}
      />
      {editing && <RecordForm target={target} eventType={editing.eventType} initial={editing} onClose={() => setEditing(null)} />}
    </Page>
  )
}
