import type { ButtonHTMLAttributes, ReactNode } from 'react'

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-stone-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-stone-500">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'w-full rounded-xl border border-stone-300 bg-white px-3 py-3 text-base focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/30'

/** 横並びの大きめ選択ボタン群 */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`min-h-12 flex-1 rounded-xl border px-3 text-base font-medium ${
            value === o.value
              ? 'border-green-700 bg-green-700 text-white'
              : 'border-stone-300 bg-white text-stone-700 active:bg-stone-100'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** ± ボタン付き整数入力 */
export function Stepper({
  value,
  onChange,
  min = 0,
}: {
  value: number
  onChange: (v: number) => void
  min?: number
}) {
  const btn = 'h-12 w-12 shrink-0 rounded-xl bg-stone-200 text-2xl font-bold text-stone-700 active:bg-stone-300'
  return (
    <div className="flex items-center gap-2">
      <button type="button" className={btn} onClick={() => onChange(Math.max(min, value - 1))} aria-label="減らす">
        −
      </button>
      <input
        type="number"
        inputMode="numeric"
        className={`${inputCls} text-center text-lg font-semibold`}
        value={Number.isFinite(value) ? value : ''}
        min={min}
        onChange={(e) => {
          const n = parseInt(e.target.value, 10)
          onChange(Number.isNaN(n) ? min : Math.max(min, n))
        }}
      />
      <button type="button" className={btn} onClick={() => onChange(value + 1)} aria-label="増やす">
        ＋
      </button>
    </div>
  )
}

export function PrimaryButton({
  children,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={`min-h-12 rounded-xl bg-green-700 px-4 text-base font-bold text-white active:bg-green-800 disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  )
}

export function SecondaryButton({
  children,
  className = '',
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={`min-h-12 rounded-xl border border-stone-300 bg-white px-4 text-base font-medium text-stone-700 active:bg-stone-100 ${className}`}
    >
      {children}
    </button>
  )
}

/** 下からせり上がるシート型モーダル（スマホ片手操作向け） */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-2xl bg-stone-50 sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="h-10 w-10 rounded-full text-2xl text-stone-500 active:bg-stone-200" aria-label="閉じる">
            ×
          </button>
        </div>
        <div className="overflow-y-auto px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{children}</div>
      </div>
    </div>
  )
}
