import { Plus } from 'lucide-react'
import { addTenorToDate, adjustWeekendDate } from '../../lib/finance'
import type { FxForwardTrade, Trade, VndBondTrade } from '../../types/ore'
import { FxForwardForm } from './FxForwardForm'
import { TradeList } from './TradeList'
import { VndBondForm } from './VndBondForm'

interface PortfolioTabProps {
  trades: Trade[]
  selectedTradeId: string
  asofDate: string
  spotUsdVnd: number
  onSelectTrade: (id: string) => void
  onChangeTrades: (next: Trade[]) => void
}

function nextUniqueId(base: string, existing: Trade[]): string {
  const used = new Set(existing.map((t) => t.id))
  let idx = 1
  while (used.has(`${base}_${idx}`)) {
    idx++
  }
  return `${base}_${idx}`
}

export function PortfolioTab({
  trades,
  selectedTradeId,
  asofDate,
  spotUsdVnd,
  onSelectTrade,
  onChangeTrades,
}: PortfolioTabProps) {
  const selectedTrade =
    trades.find((t) => t.id === selectedTradeId) || trades[0] || null

  const handleToggleEnabled = (id: string) => {
    onChangeTrades(
      trades.map((t) => (t.id === id ? { ...t, enabled: !t.enabled } : t))
    )
  }

  const handleAddFxForward = () => {
    const id = nextUniqueId('FX_FWD', trades)
    const usdAmount = 1_000_000
    const newTrade: FxForwardTrade = {
      id,
      tradeType: 'FxForward',
      enabled: true,
      counterparty: 'CPTY_A',
      nettingSet: 'CPTY_A',
      valueDate: adjustWeekendDate(addTenorToDate(asofDate, '3M'), 'following'),
      boughtCurrency: 'VND',
      boughtAmount: Math.round(usdAmount * spotUsdVnd),
      soldCurrency: 'USD',
      soldAmount: usdAmount,
    }
    onChangeTrades([...trades, newTrade])
    onSelectTrade(id)
  }

  const handleAddBond = () => {
    const id = nextUniqueId('VGB_BOND', trades)
    const newTrade: VndBondTrade = {
      id,
      tradeType: 'Bond',
      enabled: true,
      counterparty: 'CPTY_A',
      nettingSet: '',
      issuerId: 'VND_GOV',
      securityId: `VGB_${id}`,
      referenceCurveId: 'VND-IN-USD',
      settlementDays: 2,
      calendar: 'VND',
      issueDate: asofDate,
      startDate: asofDate,
      maturityDate: addTenorToDate(asofDate, '10Y'),
      payer: false,
      currency: 'VND',
      notional: 10_000_000_000,
      couponRatePct: 3.25,
      frequency: '1Y',
      dayCounter: 'ACT/ACT',
      paymentConvention: 'F',
      scheduleRule: 'Forward',
    }
    onChangeTrades([...trades, newTrade])
    onSelectTrade(id)
  }

  const handleDuplicate = (id: string) => {
    const source = trades.find((t) => t.id === id)
    if (!source) return
    const copyId = nextUniqueId(`${source.id}_COPY`, trades)
    const copy: Trade = { ...source, id: copyId }
    onChangeTrades([...trades, copy])
    onSelectTrade(copyId)
  }

  const handleDelete = (id: string) => {
    const next = trades.filter((t) => t.id !== id)
    onChangeTrades(next)
    if (selectedTradeId === id) {
      onSelectTrade(next[0]?.id || '')
    }
  }

  const handleUpdateTrade = (originalId: string, updated: Trade) => {
    onChangeTrades(trades.map((t) => (t.id === originalId ? updated : t)))
    if (originalId !== updated.id) {
      onSelectTrade(updated.id)
    }
  }

  return (
    <section
      aria-label="포트폴리오 거래 관리"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="grid grid-cols-1 divide-y divide-slate-200 dark:divide-slate-800 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        <div className="bg-slate-50/70 dark:bg-slate-900/60 lg:col-span-4">
          <TradeList
            trades={trades}
            selectedId={selectedTrade?.id || ''}
            onSelect={onSelectTrade}
            onToggleEnabled={handleToggleEnabled}
            onAddFxForward={handleAddFxForward}
            onAddBond={handleAddBond}
            onDuplicate={handleDuplicate}
            onDelete={handleDelete}
          />
        </div>

        <div className="bg-white dark:bg-slate-900 lg:col-span-8">
          {!selectedTrade ? (
            <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 px-6 py-12 text-center">
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                등록된 포트폴리오 거래가 없습니다
              </p>
              <p className="max-w-sm text-xs text-slate-500 dark:text-slate-400">
                아래 버튼으로 FX Forward 또는 VND 고정금리 국채를 추가하면 상세 조건을 바로 편집할 수 있습니다.
              </p>
              <div className="mt-2 flex flex-wrap justify-center gap-2">
                <button
                  type="button"
                  onClick={handleAddFxForward}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>FX Forward 추가</span>
                </button>
                <button
                  type="button"
                  onClick={handleAddBond}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-800 transition hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>VND 국채 추가</span>
                </button>
              </div>
            </div>
          ) : selectedTrade.tradeType === 'FxForward' ? (
            <FxForwardForm
              trade={selectedTrade}
              asofDate={asofDate}
              spotUsdVnd={spotUsdVnd}
              onChange={(updated) => handleUpdateTrade(selectedTrade.id, updated)}
            />
          ) : (
            <VndBondForm
              trade={selectedTrade}
              onChange={(updated) => handleUpdateTrade(selectedTrade.id, updated)}
            />
          )}
        </div>
      </div>
    </section>
  )
}
