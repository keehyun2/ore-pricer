import { useId } from 'react'
import { addTenorToDate } from '../../lib/finance'
import { formatNumber } from '../../lib/format'
import type { BondCurveChoice, VndBondTrade } from '../../types/ore'

interface VndBondFormProps {
  trade: VndBondTrade
  onChange: (updated: VndBondTrade) => void
}

const NOTIONAL_PRESETS = [
  { label: '10M', value: 10_000_000 },
  { label: '1B', value: 1_000_000_000 },
  { label: '10B', value: 10_000_000_000 },
  { label: '100B', value: 100_000_000_000 },
]

export function VndBondForm({ trade, onChange }: VndBondFormProps) {
  const uid = useId()
  const headingId = `${uid}-heading`
  const notionalInput = `${uid}-notional`
  const couponInput = `${uid}-coupon`
  const couponHint = `${uid}-coupon-hint`
  const refCurveInput = `${uid}-ref-curve`
  const issueDateInput = `${uid}-issue-date`
  const startDateInput = `${uid}-start-date`
  const maturityDateInput = `${uid}-maturity-date`
  const frequencyInput = `${uid}-frequency`
  const dayCounterInput = `${uid}-day-counter`
  const paymentConvInput = `${uid}-payment-conv`
  const calendarInput = `${uid}-calendar`
  const settlementDaysInput = `${uid}-settlement-days`
  const scheduleRuleInput = `${uid}-schedule-rule`
  const tradeIdInput = `${uid}-trade-id`
  const issuerIdInput = `${uid}-issuer-id`
  const securityIdInput = `${uid}-security-id`

  const annualCouponVnd = trade.notional * (trade.couponRatePct / 100)

  return (
    <form
      aria-labelledby={headingId}
      onSubmit={(e) => e.preventDefault()}
      className="p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
              Bond · VND Fixed Government
            </span>
            {!trade.enabled && (
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                평가 제외됨
              </span>
            )}
          </div>
          <h3 id={headingId} className="mt-1.5 text-base font-bold text-slate-900 dark:text-slate-100">
            VND 고정금리 국채 상세{' '}
            <span className="font-mono text-sm font-semibold text-slate-500 dark:text-slate-400">
              ({trade.id || '미지정'})
            </span>
          </h3>
        </div>

        <div
          role="group"
          aria-label="포지션 방향"
          className="flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800/80"
        >
          <button
            type="button"
            aria-pressed={!trade.payer}
            onClick={() => onChange({ ...trade, payer: false })}
            className={`rounded-md px-3 py-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              !trade.payer
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            매수 (Long / Receive)
          </button>
          <button
            type="button"
            aria-pressed={trade.payer}
            onClick={() => onChange({ ...trade, payer: true })}
            className={`rounded-md px-3 py-1.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
              trade.payer
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            매도 (Short / Pay)
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/50 sm:grid-cols-3">
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            액면가 · 포지션
          </p>
          <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {formatNumber(trade.notional, 0)} VND{' '}
            <span
              className={`text-xs font-semibold ${
                trade.payer
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-indigo-700 dark:text-indigo-400'
              }`}
            >
              ({trade.payer ? 'Short' : 'Long'})
            </span>
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            표면금리 · 연간 이표
          </p>
          <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {trade.couponRatePct.toFixed(2)}%{' '}
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              ({formatNumber(annualCouponVnd, 0)} VND)
            </span>
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
            만기일 · 할인 커브
          </p>
          <p className="mt-0.5 font-mono text-sm font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {trade.maturityDate}{' '}
            <span className="text-xs font-medium text-indigo-700 dark:text-indigo-400">
              {trade.referenceCurveId}
            </span>
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-6">
        <fieldset>
          <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            핵심 계약 조건
          </legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor={notionalInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                액면가 (Notional, VND)
              </label>
              <input
                id={notionalInput}
                name="notional"
                type="number"
                step="1000000"
                value={trade.notional}
                onChange={(e) =>
                  onChange({ ...trade, notional: Number(e.target.value) || 0 })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {NOTIONAL_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => onChange({ ...trade, notional: p.value })}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-700"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor={couponInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                표면금리 (Coupon Rate, %)
              </label>
              <input
                id={couponInput}
                name="couponRatePct"
                type="number"
                step="0.05"
                value={trade.couponRatePct}
                aria-describedby={couponHint}
                onChange={(e) =>
                  onChange({
                    ...trade,
                    couponRatePct: Number(e.target.value) || 0,
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <p
                id={couponHint}
                className="mt-1.5 text-[11px] text-slate-500 tabular-nums dark:text-slate-400"
              >
                연간 이표: {formatNumber(annualCouponVnd, 0)} VND
              </p>
            </div>

            <div>
              <label
                htmlFor={refCurveInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                할인 기준 커브 (Reference Curve)
              </label>
              <select
                id={refCurveInput}
                name="referenceCurveId"
                value={trade.referenceCurveId}
                onChange={(e) =>
                  onChange({
                    ...trade,
                    referenceCurveId: e.target.value as BondCurveChoice,
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="VND-IN-USD">VND-IN-USD (FX 내재 커브)</option>
                <option value="VND-GOV-ZERO">VND-GOV-ZERO (국채 제로 커브)</option>
              </select>
            </div>
          </div>
        </fieldset>

        <fieldset className="border-t border-slate-100 pt-5 dark:border-slate-800">
          <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            일정 및 이표 스케줄
          </legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor={issueDateInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                발행일 (Issue Date)
              </label>
              <input
                id={issueDateInput}
                name="issueDate"
                type="date"
                value={trade.issueDate}
                onChange={(e) =>
                  onChange({
                    ...trade,
                    issueDate: e.target.value,
                    startDate: e.target.value,
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor={startDateInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                이자기산일 (Start Date)
              </label>
              <input
                id={startDateInput}
                name="startDate"
                type="date"
                value={trade.startDate}
                onChange={(e) => onChange({ ...trade, startDate: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor={maturityDateInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                만기일 (Maturity Date)
              </label>
              <input
                id={maturityDateInput}
                name="maturityDate"
                type="date"
                value={trade.maturityDate}
                onChange={(e) =>
                  onChange({ ...trade, maturityDate: e.target.value })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {['5Y', '10Y', '15Y', '20Y'].map((tenor) => (
                  <button
                    key={tenor}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...trade,
                        maturityDate: addTenorToDate(trade.issueDate, tenor),
                      })
                    }
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-700"
                  >
                    발행+{tenor}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label
                htmlFor={frequencyInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                이표 주기 (Frequency)
              </label>
              <select
                id={frequencyInput}
                name="frequency"
                value={trade.frequency}
                onChange={(e) =>
                  onChange({
                    ...trade,
                    frequency: e.target.value as VndBondTrade['frequency'],
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="1Y">1Y (연 1회)</option>
                <option value="6M">6M (반기)</option>
                <option value="3M">3M (분기)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor={dayCounterInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                일수계산 (Day Counter)
              </label>
              <select
                id={dayCounterInput}
                name="dayCounter"
                value={trade.dayCounter}
                onChange={(e) =>
                  onChange({
                    ...trade,
                    dayCounter: e.target.value as VndBondTrade['dayCounter'],
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="ACT/ACT">ACT/ACT</option>
                <option value="ACT/365">ACT/365</option>
                <option value="ACT/360">ACT/360</option>
                <option value="30/360">30/360</option>
              </select>
            </div>

            <div>
              <label
                htmlFor={scheduleRuleInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                스케줄 규칙 (Schedule Rule)
              </label>
              <select
                id={scheduleRuleInput}
                name="scheduleRule"
                value={trade.scheduleRule}
                onChange={(e) =>
                  onChange({
                    ...trade,
                    scheduleRule: e.target.value as VndBondTrade['scheduleRule'],
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="Forward">Forward</option>
                <option value="Backward">Backward</option>
              </select>
            </div>
          </div>
        </fieldset>

        <fieldset className="border-t border-slate-100 pt-5 dark:border-slate-800">
          <legend className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            결제 규칙 및 종목 식별
          </legend>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor={paymentConvInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                영업일 규칙
              </label>
              <select
                id={paymentConvInput}
                name="paymentConvention"
                value={trade.paymentConvention}
                onChange={(e) =>
                  onChange({
                    ...trade,
                    paymentConvention: e.target
                      .value as VndBondTrade['paymentConvention'],
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="F">Following (F)</option>
                <option value="MF">Mod. Following (MF)</option>
                <option value="P">Preceding (P)</option>
              </select>
            </div>

            <div>
              <label
                htmlFor={calendarInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                캘린더 (Calendar)
              </label>
              <select
                id={calendarInput}
                name="calendar"
                value={trade.calendar}
                onChange={(e) =>
                  onChange({
                    ...trade,
                    calendar: e.target.value as VndBondTrade['calendar'],
                  })
                }
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="VND">VND (베트남 휴일)</option>
                <option value="TARGET">TARGET</option>
                <option value="WeekendsOnly">WeekendsOnly</option>
                <option value="US">US</option>
              </select>
            </div>

            <div>
              <label
                htmlFor={settlementDaysInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                결제일수 (Settlement Days)
              </label>
              <div className="relative">
                <input
                  id={settlementDaysInput}
                  name="settlementDays"
                  type="number"
                  min={0}
                  max={10}
                  value={trade.settlementDays}
                  onChange={(e) =>
                    onChange({
                      ...trade,
                      settlementDays: Number(e.target.value) || 0,
                    })
                  }
                  className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-3 pr-10 font-mono text-sm text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs font-medium text-slate-400">
                  일
                </span>
              </div>
            </div>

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
                htmlFor={issuerIdInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                발행자 (IssuerId)
              </label>
              <input
                id={issuerIdInput}
                name="issuerId"
                type="text"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                value={trade.issuerId}
                onChange={(e) => onChange({ ...trade, issuerId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label
                htmlFor={securityIdInput}
                className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                종목코드 (SecurityId)
              </label>
              <input
                id={securityIdInput}
                name="securityId"
                type="text"
                spellCheck={false}
                autoCapitalize="none"
                autoCorrect="off"
                value={trade.securityId}
                onChange={(e) =>
                  onChange({ ...trade, securityId: e.target.value })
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
