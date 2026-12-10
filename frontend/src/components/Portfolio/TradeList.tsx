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
  return (
    <div className="flex flex-col rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
        <div>
          <h2 className="text-sm font-bold text-slate-900">포트폴리오 거래</h2>
          <p className="text-xs text-slate-500">
            활성 {trades.filter((t) => t.enabled).length}건 / 전체 {trades.length}건
          </p>
        </div>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={onAddFxForward}
            className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>FX Fwd</span>
          </button>
          <button
            type="button"
            onClick={onAddBond}
            className="flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>VND 국채</span>
          </button>
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {trades.length === 0 && (
          <div className="p-6 text-center text-xs text-slate-500">
            등록된 거래가 없습니다. 상단 버튼으로 FX Forward 또는 VND 국채를 추가하세요.
          </div>
        )}

        {trades.map((trade) => {
          const isSelected = trade.id === selectedId
          const isFx = trade.tradeType === 'FxForward'

          return (
            <div
              key={trade.id}
              onClick={() => onSelect(trade.id)}
              className={`group cursor-pointer px-4 py-3 transition ${
                isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={trade.enabled}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => onToggleEnabled(trade.id)}
                    className="mt-1 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${
                          isFx
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-indigo-100 text-indigo-800'
                        }`}
                      >
                        {isFx ? 'FX FWD' : 'VND BOND'}
                      </span>
                      <span
                        className={`text-sm font-semibold ${
                          trade.enabled ? 'text-slate-900' : 'text-slate-400 line-through'
                        }`}
                      >
                        {trade.id}
                      </span>
                    </div>

                    <div className="mt-1 text-xs text-slate-600 tabular-nums">
                      {isFx ? (
                        <>
                          <span>
                            +{formatCurrency(trade.boughtAmount, trade.boughtCurrency)}
                          </span>
                          <span className="mx-1 text-slate-400">/</span>
                          <span>
                            -{formatCurrency(trade.soldAmount, trade.soldCurrency)}
                          </span>
                          <span className="ml-2 font-mono text-[11px] text-slate-400">
                            ({trade.valueDate})
                          </span>
                        </>
                      ) : (
                        <>
                          <span>{formatCurrency(trade.notional, 'VND')}</span>
                          <span className="mx-1.5 text-slate-400">·</span>
                          <span>Cpn {trade.couponRatePct.toFixed(2)}%</span>
                          <span className="ml-2 font-mono text-[11px] text-slate-400">
                            (~{trade.maturityDate})
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div
                  className="flex items-center gap-1 opacity-75 group-hover:opacity-100"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => onDuplicate(trade.id)}
                    title="거래 복제"
                    className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(trade.id)}
                    title="거래 삭제"
                    className="rounded p-1 text-slate-400 hover:bg-rose-100 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
