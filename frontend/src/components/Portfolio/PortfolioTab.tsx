import { addTenorToDate } from '../../lib/finance'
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
      valueDate: addTenorToDate(asofDate, '3M'),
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
      calendar: 'TARGET',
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
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      <div className="lg:col-span-4">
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

      <div className="lg:col-span-8">
        {!selectedTrade ? (
          <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white text-sm text-slate-500">
            왼쪽에서 거래를 선택하거나 새 거래를 추가하세요.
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
  )
}
