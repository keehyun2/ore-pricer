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
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span className="rounded bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-800">
            Bond · VND Fixed Government
          </span>
          <h3 className="mt-1 text-base font-bold text-slate-900">
            VND 고정금리 국채 상세
          </h3>
        </div>

        <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => onChange({ ...trade, payer: false })}
            className={`rounded-md px-3 py-1.5 transition ${
              !trade.payer
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            매수 (Long / Receive)
          </button>
          <button
            type="button"
            onClick={() => onChange({ ...trade, payer: true })}
            className={`rounded-md px-3 py-1.5 transition ${
              trade.payer
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            매도 (Short / Pay)
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
            액면가 (Notional, VND)
          </label>
          <input
            type="number"
            step="1000000"
            value={trade.notional}
            onChange={(e) =>
              onChange({ ...trade, notional: Number(e.target.value) || 0 })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <div className="mt-1.5 flex flex-wrap gap-1">
            {NOTIONAL_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onChange({ ...trade, notional: p.value })}
                className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            표면금리 (Coupon Rate, %)
          </label>
          <input
            type="number"
            step="0.05"
            value={trade.couponRatePct}
            onChange={(e) =>
              onChange({
                ...trade,
                couponRatePct: Number(e.target.value) || 0,
              })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <p className="mt-1.5 text-[11px] text-slate-500">
            연간 이표: {formatNumber(trade.notional * (trade.couponRatePct / 100), 0)} VND
          </p>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            발행일 (Issue Date)
          </label>
          <input
            type="date"
            value={trade.issueDate}
            onChange={(e) =>
              onChange({
                ...trade,
                issueDate: e.target.value,
                startDate: e.target.value,
              })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            이자기산일 (Start Date)
          </label>
          <input
            type="date"
            value={trade.startDate}
            onChange={(e) => onChange({ ...trade, startDate: e.target.value })}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            만기일 (Maturity Date)
          </label>
          <input
            type="date"
            value={trade.maturityDate}
            onChange={(e) =>
              onChange({ ...trade, maturityDate: e.target.value })
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <div className="mt-1.5 flex flex-wrap gap-1">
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
                className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600 hover:bg-slate-100"
              >
                발행+{tenor}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            이표 주기 (Frequency)
          </label>
          <select
            value={trade.frequency}
            onChange={(e) =>
              onChange({
                ...trade,
                frequency: e.target.value as VndBondTrade['frequency'],
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="1Y">1Y (연 1회)</option>
            <option value="6M">6M (반기)</option>
            <option value="3M">3M (분기)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            일수계산 (Day Counter)
          </label>
          <select
            value={trade.dayCounter}
            onChange={(e) =>
              onChange({
                ...trade,
                dayCounter: e.target.value as VndBondTrade['dayCounter'],
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="ACT/ACT">ACT/ACT</option>
            <option value="ACT/365">ACT/365</option>
            <option value="ACT/360">ACT/360</option>
            <option value="30/360">30/360</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            할인 기준 커브 (Reference Curve)
          </label>
          <select
            value={trade.referenceCurveId}
            onChange={(e) =>
              onChange({
                ...trade,
                referenceCurveId: e.target.value as BondCurveChoice,
              })
            }
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          >
            <option value="VND-IN-USD">VND-IN-USD (FX 내재 커브)</option>
            <option value="VND-GOV-ZERO">VND-GOV-ZERO (국채 제로 커브)</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            영업일 규칙 / 캘린더
          </label>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={trade.paymentConvention}
              onChange={(e) =>
                onChange({
                  ...trade,
                  paymentConvention: e.target
                    .value as VndBondTrade['paymentConvention'],
                })
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            >
              <option value="F">Following (F)</option>
              <option value="MF">Mod. Following (MF)</option>
              <option value="P">Preceding (P)</option>
            </select>
            <select
              value={trade.calendar}
              onChange={(e) =>
                onChange({
                  ...trade,
                  calendar: e.target.value as VndBondTrade['calendar'],
                })
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            >
              <option value="TARGET">TARGET</option>
              <option value="WeekendsOnly">WeekendsOnly</option>
              <option value="US">US</option>
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-600">
            결제일수 / 스케줄 규칙
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input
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
              className="rounded-lg border border-slate-300 px-2.5 py-2 font-mono text-xs focus:border-indigo-500 focus:outline-none"
            />
            <select
              value={trade.scheduleRule}
              onChange={(e) =>
                onChange({
                  ...trade,
                  scheduleRule: e.target.value as VndBondTrade['scheduleRule'],
                })
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            >
              <option value="Forward">Forward</option>
              <option value="Backward">Backward</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              발행자 (IssuerId)
            </label>
            <input
              type="text"
              value={trade.issuerId}
              onChange={(e) => onChange({ ...trade, issuerId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-600">
              종목코드 (SecurityId)
            </label>
            <input
              type="text"
              value={trade.securityId}
              onChange={(e) =>
                onChange({ ...trade, securityId: e.target.value })
              }
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  )
}
