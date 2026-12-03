import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { Page } from '../components/Layout'
import { db } from '../db'
import { ARCHIVE_REASON_LABEL, TYPE_LABEL } from '../lib/labels'
import { fmtDate } from '../lib/util'

export function ArchiveList() {
  const targets = useLiveQuery(
    async () => (await db.targets.where('status').equals('archived').toArray()).sort((a, b) => (b.archivedAt ?? '').localeCompare(a.archivedAt ?? '')),
    [],
  )
  return (
    <Page title="アーカイブ一覧">
      {targets?.length === 0 && <p className="py-12 text-center text-stone-500">アーカイブ済みの対象はありません</p>}
      <ul className="space-y-2">
        {targets?.map((t) => (
          <li key={t.id}>
            <Link to={`/targets/${t.id}`} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm active:bg-stone-50">
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{t.name}</div>
                <div className="truncate text-sm text-stone-500">
                  {TYPE_LABEL[t.type]}・{t.species || '種名未設定'}
                </div>
              </div>
              <div className="shrink-0 text-right text-sm">
                <div className="font-semibold">{ARCHIVE_REASON_LABEL[t.archiveReason ?? 'other']}</div>
                <div className="text-stone-500">{fmtDate(t.archivedAt)}</div>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </Page>
  )
}
