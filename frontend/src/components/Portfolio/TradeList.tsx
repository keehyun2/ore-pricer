import { Copy, Plus, Trash2 } from 'lucide-react'
import { formatCurrency } from '../../lib/format'
import type { Trade } from '../../types/ore'

interface TradeListProps {
  trades: Trade[]
  selectedId: string
  onSelect: (id: string) => void
  onToggleEnabled: (id: string) => void
  onAddFxForward: () => void
  onAddBond: () => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
}

export function TradeList({
  trades,
  selectedId,
  onSelect,
  onToggleEnabled,
  onAddFxForward,
  onAddBond,
  onDuplicate,
  onDelete,
}: TradeListProps) {
  const activeCount = trades.filter((t) => t.enabled).length
  const fxCount = trades.filter((t) => t.tradeType === 'FxForward').length
  const bondCount = trades.length - fxCount

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-200 bg-white/80 px-4 py-3.5 dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              포트폴리오 거래
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-300">
              활성 {activeCount}/{trades.length}
            </span>
          </div>
          {trades.length > 0 && (
            <span className="text-[11px] font-medium text-slate-500 tabular-nums dark:text-slate-400">
              FX {fxCount} · 국채 {bondCount}
            </span>
          )}
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onAddFxForward}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>FX Fwd 추가</span>
          </button>
          <button
            type="button"
            onClick={onAddBond}
            className="flex items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/80 px-2.5 py-1.5 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>VND 국채 추가</span>
          </button>
        </div>
      </div>

      <div
        role="listbox"
        aria-label="거래 목록"
        className="divide-y divide-slate-200/70 dark:divide-slate-800 lg:max-h-[calc(100vh-13.5rem)] lg:overflow-y-auto"
      >
        {trades.length === 0 && (
          <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            상단 버튼으로 거래를 추가하세요.
          </div>
        )}

        {trades.map((trade) => {
          const isSelected = trade.id === selectedId
          const isFx = trade.tradeType === 'FxForward'

          return (
            <div
              key={trade.id}
              role="option"
              aria-selected={isSelected}
              onClick={() => onSelect(trade.id)}
              className={`group relative cursor-pointer border-l-[3px] px-3.5 py-3 transition ${
                isSelected
                  ? 'border-l-indigo-600 bg-white dark:border-l-indigo-400 dark:bg-slate-800/80'
                  : 'border-l-transparent bg-transparent hover:bg-white/70 dark:hover:bg-slate-800/40'
              } ${!trade.enabled ? 'opacity-65' : ''}`}
            >
              <div className="flex items-start gap-2.5">
                <input
                  type="checkbox"
                  checked={trade.enabled}
                  aria-label={`${trade.id} 평가 포함`}
                  onClick={(e) => e.stopPropagation()}
                  onChange={() => onToggleEnabled(trade.id)}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-indigo-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-1 dark:border-slate-600 dark:accent-indigo-400"
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${
                          isFx
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300'
                        }`}
                      >
                        {isFx ? 'FX FWD' : 'VND BOND'}
                      </span>
                      <span
                        className={`truncate text-sm font-semibold ${
                          trade.enabled
                            ? 'text-slate-900 dark:text-slate-100'
                            : 'text-slate-500 line-through dark:text-slate-500'
                        }`}
                      >
                        {trade.id}
                      </span>
                      {!trade.enabled && (
                        <span className="shrink-0 rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          제외
                        </span>
                      )}
                    </div>

                    <div
                      className={`flex shrink-0 items-center gap-0.5 transition ${
                        isSelected
                          ? 'opacity-100'
                          : 'opacity-60 group-hover:opacity-100'
                      }`}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onDuplicate(trade.id)}
                        title="거래 복제"
                        aria-label={`${trade.id} 복제`}
                        className="rounded-md p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(trade.id)}
                        title="거래 삭제"
                        aria-label={`${trade.id} 삭제`}
                        className="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-1.5 flex items-baseline justify-between gap-2 text-xs tabular-nums">
                    <div className="min-w-0 truncate text-slate-700 dark:text-slate-300">
                      {isFx ? (
                        <>
                          <span className="font-medium text-emerald-700 dark:text-emerald-400">
                            +{formatCurrency(trade.boughtAmount, trade.boughtCurrency)}
                          </span>
                          <span className="mx-1 text-slate-300 dark:text-slate-600">/</span>
                          <span className="text-slate-600 dark:text-slate-400">
                            -{formatCurrency(trade.soldAmount, trade.soldCurrency)}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="font-medium text-slate-800 dark:text-slate-200">
                            {formatCurrency(trade.notional, 'VND')}
                          </span>
                          <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
                          <span className="text-slate-600 dark:text-slate-400">
                            Cpn {trade.couponRatePct.toFixed(2)}%
                          </span>
                        </>
                      )}
                    </div>

                    <span className="shrink-0 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {isFx ? trade.valueDate : `~${trade.maturityDate}`}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
