import { addTenorToDate } from '../../lib/finance'
import { formatNumber } from '../../lib/format'
import type { FxForwardTrade } from '../../types/ore'

interface FxForwardFormProps {
  trade: FxForwardTrade
  asofDate: string
  spotUsdVnd: number
  onChange: (updated: FxForwardTrade) => void
}

const VALUE_DATE_TENORS = ['1W', '1M', '3M', '6M', '1Y']

export function FxForwardForm({
  trade,
  asofDate,
  spotUsdVnd,
  onChange,
}: FxForwardFormProps) {
  const isBuyUsd = trade.boughtCurrency === 'USD'
  const usdAmount = isBuyUsd ? trade.boughtAmount : trade.soldAmount
  const vndAmount = isBuyUsd ? trade.soldAmount : trade.boughtAmount
  const contractRate = usdAmount > 0 ? vndAmount / usdAmount : 0

  const setDirection = (buyUsd: boolean) => {
    if (buyUsd === isBuyUsd) return
    onChange({
      ...trade,
      boughtCurrency: buyUsd ? 'USD' : 'VND',
      boughtAmount: buyUsd ? usdAmount : vndAmount,
      soldCurrency: buyUsd ? 'VND' : 'USD',
      soldAmount: buyUsd ? vndAmount : usdAmount,
    })
  }

  const handleUsdChange = (nextUsd: number) => {
    const safeUsd = Number.isFinite(nextUsd) ? nextUsd : 0
    const rate = contractRate > 0 ? contractRate : spotUsdVnd
    const nextVnd = Math.round(safeUsd * rate)
    onChange({
      ...trade,
      boughtAmount: isBuyUsd ? safeUsd : nextVnd,
      soldAmount: isBuyUsd ? nextVnd : safeUsd,
    })
  }

  const handleContractRateChange = (nextRate: number) => {
    const safeRate = Number.isFinite(nextRate) ? nextRate : 0
    const nextVnd = Math.round(usdAmount * safeRate)
    onChange({
      ...trade,
      boughtAmount: isBuyUsd ? usdAmount : nextVnd,
      soldAmount: isBuyUsd ? nextVnd : usdAmount,
    })
  }

  const handleVndChange = (nextVnd: number) => {
    const safeVnd = Number.isFinite(nextVnd) ? nextVnd : 0
    onChange({
      ...trade,
      boughtAmount: isBuyUsd ? usdAmount : safeVnd,
      soldAmount: isBuyUsd ? safeVnd : usdAmount,
    })
  }

  const rateDiffFromSpot = contractRate - spotUsdVnd

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
            FxForward · USD/VND
          </span>
          <h3 className="mt-1 text-base font-bold text-slate-900">
            선물환 계약 상세
          </h3>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setDirection(true)}
            className={`rounded-md px-3 py-1.5 transition ${
              isBuyUsd
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            USD 매수 / VND 매도
          </button>
          <button
            type="button"
            onClick={() => setDirection(false)}
            className={`rounded-md px-3 py-1.5 transition ${
              !isBuyUsd
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            VND 매수 / USD 매도
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            거래 ID (Trade ID)
          </label>
          <input
            type="text"
            value={trade.id}
            onChange={(e) => onChange({ ...trade, id: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            결제일 (Value Date)
          </label>
          <input
            type="date"
            value={trade.valueDate}
            onChange={(e) => onChange({ ...trade, valueDate: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <div className="mt-1.5 flex flex-wrap gap-1">
            {VALUE_DATE_TENORS.map((tenor) => (
              <button
                key={tenor}
                type="button"
                onClick={() =>
                  onChange({
                    ...trade,
                    valueDate: addTenorToDate(asofDate, tenor),
                  })
                }
                className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
              >
                +{tenor}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            USD 명목금액 ({isBuyUsd ? '매수' : '매도'})
          </label>
          <input
            type="number"
            step="1000"
            value={usdAmount}
            onChange={(e) => handleUsdChange(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <div className="mt-1.5 flex flex-wrap gap-1">
            {[100_000, 1_000_000, 5_000_000, 10_000_000].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => handleUsdChange(amt)}
                className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
              >
                ${amt >= 1_000_000 ? `${amt / 1_000_000}M` : `${amt / 1000}K`}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            약정 선물환율 (USD/VND)
          </label>
          <input
            type="number"
            step="1"
            value={Number(contractRate.toFixed(2))}
            onChange={(e) => handleContractRateChange(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <p className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
            현재 Spot: <span className="font-semibold">{formatNumber(spotUsdVnd, 0)}</span>{' '}
            (차이: {rateDiffFromSpot >= 0 ? '+' : ''}
            {formatNumber(rateDiffFromSpot, 2)} VND)
          </p>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            VND 금액 ({isBuyUsd ? '매도' : '매수'})
          </label>
          <input
            type="number"
            step="1000000"
            value={vndAmount}
            onChange={(e) => handleVndChange(Number(e.target.value))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              거래상대방
            </label>
            <input
              type="text"
              value={trade.counterparty}
              onChange={(e) =>
                onChange({ ...trade, counterparty: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              NettingSet
            </label>
            <input
              type="text"
              value={trade.nettingSet}
              onChange={(e) =>
                onChange({ ...trade, nettingSet: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700">
        <span className="font-semibold text-slate-900">거래 요약:</span>{' '}
        결제일 <span className="font-mono font-semibold">{trade.valueDate}</span>에{' '}
        <span className="font-mono font-semibold text-emerald-700">
          {formatNumber(trade.boughtAmount, trade.boughtCurrency === 'VND' ? 0 : 2)}{' '}
          {trade.boughtCurrency}
        </span>
        를 매수하고{' '}
        <span className="font-mono font-semibold text-rose-700">
          {formatNumber(trade.soldAmount, trade.soldCurrency === 'VND' ? 0 : 2)}{' '}
          {trade.soldCurrency}
        </span>
        를 매도합니다 (내재 약정환율{' '}
        <span className="font-mono font-semibold">{formatNumber(contractRate, 2)}</span>).
      </div>
    </div>
  )
}
