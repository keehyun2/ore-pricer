import { useId } from 'react'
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
  const uid = useId()
  const headingId = `${uid}-heading`
  const tradeIdInput = `${uid}-trade-id`
  const valueDateInput = `${uid}-value-date`
  const usdAmountInput = `${uid}-usd-amount`
  const contractRateInput = `${uid}-contract-rate`
  const contractRateHint = `${uid}-contract-rate-hint`
  const vndAmountInput = `${uid}-vnd-amount`
  const counterpartyInput = `${uid}-counterparty`
  const nettingSetInput = `${uid}-netting-set`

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
    <form
      aria-labelledby={headingId}
      onSubmit={(e) => e.preventDefault()}
      className="p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              FxForward · USD/VND
            </span>
            {!trade.enabled && (
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                평가 제외됨
              </span>
            )}
          </div>
          <h3 id={headingId} className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
            선물환 계약 상세{' '}
            <span className="font-mono text-sm font-semibold text-slate-500 dark:text-slate-400">
              ({trade.id || '미지정'})
            </span>
          </h3>
        </div>

        <div
          role="group"
          aria-label="거래 방향"
          className="flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800/80"
        >
          <button
            type="button"
            aria-pressed={isBuyUsd}
            onClick={() => setDirection(true)}
            className={`rounded-md px-3 py-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 ${
              isBuyUsd
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            USD 매수 / VND 매도
          </button>
          <button
            type="button"
            aria-pressed={!isBuyUsd}
            onClick={() => setDirection(false)}
            className={`rounded-md px-3 py-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              !isBuyUsd
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            VND 매수 / USD 매도
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/50 sm:grid-cols-3">
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">매수 금액</p>
          <p className="mt-0.5 font-mono text-sm font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {formatNumber(trade.boughtAmount, trade.boughtCurrency === 'VND' ? 0 : 2)}{' '}
            {trade.boughtCurrency}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">매도 금액</p>
          <p className="mt-0.5 font-mono text-sm font-bold text-rose-700 tabular-nums dark:text-rose-400">
            {formatNumber(trade.soldAmount, trade.soldCurrency === 'VND' ? 0 : 2)}{' '}
            {trade.soldCurrency}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            내재 약정환율 · 결제일
          </p>
          <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {formatNumber(contractRate, 2)}{' '}
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              ({trade.valueDate})
            </span>
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-6">
        <fieldset>
          <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            계약 조건 및 금액
          </legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor={usdAmountInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                USD 명목금액 ({isBuyUsd ? '매수' : '매도'})
              </label>
              <input
                id={usdAmountInput}
                name="usdAmount"
                type="number"
                step="1000"
                value={usdAmount}
                onChange={(e) => handleUsdChange(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {[100_000, 1_000_000, 5_000_000, 10_000_000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => handleUsdChange(amt)}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-700"
                  >
                    ${amt >= 1_000_000 ? `${amt / 1_000_000}M` : `${amt / 1000}K`}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor={contractRateInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                약정 선물환율 (USD/VND)
              </label>
              <input
                id={contractRateInput}
                name="contractRate"
                type="number"
                step="1"
                value={Number(contractRate.toFixed(2))}
                aria-describedby={contractRateHint}
                onChange={(e) => handleContractRateChange(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <p
                id={contractRateHint}
                className="mt-1.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400"
              >
                현재 Spot:{' '}
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {formatNumber(spotUsdVnd, 0)}
                </span>{' '}
                (차이: {rateDiffFromSpot >= 0 ? '+' : ''}
                {formatNumber(rateDiffFromSpot, 2)} VND)
              </p>
            </div>

            <div>
              <label
                htmlFor={vndAmountInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                VND 금액 ({isBuyUsd ? '매도' : '매수'})
              </label>
              <input
                id={vndAmountInput}
                name="vndAmount"
                type="number"
                step="1000000"
                value={vndAmount}
                onChange={(e) => handleVndChange(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor={valueDateInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                결제일 (Value Date)
              </label>
              <input
                id={valueDateInput}
                name="valueDate"
                type="date"
                value={trade.valueDate}
                onChange={(e) => onChange({ ...trade, valueDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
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
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-700"
                  >
                    +{tenor}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </fieldset>

        <fieldset className="border-t border-slate-100 pt-5 dark:border-slate-800">
          <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            식별 및 거래상대방
          </legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor={tradeIdInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                거래 ID (Trade ID)
              </label>
              <input
                id={tradeIdInput}
                name="tradeId"
                type="text"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                value={trade.id}
                onChange={(e) => onChange({ ...trade, id: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor={counterpartyInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                거래상대방
              </label>
              <input
                id={counterpartyInput}
                name="counterparty"
                type="text"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                value={trade.counterparty}
                onChange={(e) =>
                  onChange({ ...trade, counterparty: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor={nettingSetInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                NettingSet
              </label>
              <input
                id={nettingSetInput}
                name="nettingSet"
                type="text"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                value={trade.nettingSet}
                onChange={(e) =>
                  onChange({ ...trade, nettingSet: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>
        </fieldset>
      </div>
    </form>
  )
}
