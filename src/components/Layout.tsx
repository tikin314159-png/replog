import type { ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'

export function Page({ title, back, actions, children }: { title: string; back?: boolean; actions?: ReactNode; children: ReactNode }) {
  const navigate = useNavigate()
  return (
    <div className="mx-auto min-h-dvh max-w-3xl pb-24">
      <header className="sticky top-0 z-30 flex items-center gap-2 bg-green-800 px-3 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white shadow">
        {back && (
          <button type="button" onClick={() => navigate(-1)} className="h-10 w-10 rounded-full text-2xl active:bg-green-900" aria-label="戻る">
            ‹
          </button>
        )}
        <h1 className="min-w-0 flex-1 truncate text-lg font-bold">{title}</h1>
        {actions}
      </header>
      <main className="p-3">{children}</main>
      <BottomNav />
    </div>
  )
}

function BottomNav() {
  const item = ({ isActive }: { isActive: boolean }) =>
    `flex flex-1 flex-col items-center gap-0.5 py-2 text-xs ${isActive ? 'font-bold text-green-800' : 'text-stone-500'}`
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)]">
      <div className="mx-auto flex max-w-3xl">
        <NavLink to="/" end className={item}>
          <span className="text-xl">🏠</span>飼育中
        </NavLink>
        <NavLink to="/feed" className={item}>
          <span className="text-xl">🦗</span>一括給餌
        </NavLink>
        <NavLink to="/archive" className={item}>
          <span className="text-xl">🗃️</span>アーカイブ
        </NavLink>
        <NavLink to="/data" className={item}>
          <span className="text-xl">💾</span>データ
        </NavLink>
        <NavLink to="/settings" className={item}>
          <span className="text-xl">⚙️</span>設定
        </NavLink>
      </div>
    </nav>
  )
}
