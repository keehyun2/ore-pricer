import { useId, useMemo, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ClipboardPaste, Plus, RotateCcw, Trash2, Zap } from 'lucide-react'
import { DEFAULT_SCENARIO_SHOCKS } from '../../data/defaults'
import { parseTabularQuotes } from '../../lib/finance'
import { formatNumber } from '../../lib/format'
import type { MarketDataState, ScenarioShocks } from '../../types/ore'

interface MarketDataTabProps {
  market: MarketDataState
  shocks: ScenarioShocks
  asofDate: string
  isDark?: boolean
  onChangeMarket: (next: MarketDataState) => void
  onChangeShocks: (next: ScenarioShocks) => void
}

type MarketSubTab = 'fx' | 'sofr' | 'vndZero'

export function MarketDataTab({
  market,
  shocks,
  asofDate,
  isDark = false,
  onChangeMarket,
  onChangeShocks,
}: MarketDataTabProps) {
  const uid = useId()
  const [subTab, setSubTab] = useState<MarketSubTab>('fx')
  const [pasteText, setPasteText] = useState('')
  const [showPasteBox, setShowPasteBox] = useState(false)
  const [pasteNotice, setPasteNotice] = useState<string | null>(null)
  const [newTenor, setNewTenor] = useState('')
  const [newValue, setNewValue] = useState('')

  const shockedSpot = Math.max(
    0.0001,
    market.fxSpotUsdVnd * (1 + shocks.fxSpotPct / 100)
  )

  const hasShock =
    shocks.fxSpotPct !== 0 ||
    shocks.fxForwardPointsShift !== 0 ||
    shocks.usdSofrBp !== 0 ||
    shocks.vndGovZeroBp !== 0

  const activeSubTabHasShock =
    subTab === 'fx'
      ? shocks.fxSpotPct !== 0 || shocks.fxForwardPointsShift !== 0
      : subTab === 'sofr'
        ? shocks.usdSofrBp !== 0
        : shocks.vndGovZeroBp !== 0

  const previewChartData = useMemo(() => {
    if (subTab === 'fx') {
      return market.fxForwardPoints.map((row) => ({
        tenor: row.tenor,
        base: Number((market.fxSpotUsdVnd + row.points).toFixed(2)),
        shocked: Number(
          (shockedSpot + row.points + shocks.fxForwardPointsShift).toFixed(2)
        ),
      }))
    }
    if (subTab === 'sofr') {
      return market.usdSofrOis.map((row) => ({
        tenor: row.tenor,
        base: Number(row.ratePct.toFixed(4)),
        shocked: Number((row.ratePct + shocks.usdSofrBp / 100).toFixed(4)),
      }))
    }
    return market.vndGovZero.map((row) => ({
      tenor: row.tenor,
      base: Number(row.ratePct.toFixed(4)),
      shocked: Number((row.ratePct + shocks.vndGovZeroBp / 100).toFixed(4)),
    }))
  }, [subTab, market, shockedSpot, shocks])

  const firstPoint = previewChartData[0]
  const lastPoint = previewChartData[previewChartData.length - 1]

  const handleApplyPaste = () => {
    const parsed = parseTabularQuotes(pasteText)
    if (parsed.length === 0) {
      setPasteNotice(
        '인식된 데이터가 없습니다. "Tenor[Tab]값" 형식으로 붙여넣으세요.'
      )
      return
    }

    if (subTab === 'fx') {
      onChangeMarket({
        ...market,
        fxForwardPoints: parsed.map((p) => ({ tenor: p.tenor, points: p.value })),
      })
    } else if (subTab === 'sofr') {
      onChangeMarket({
        ...market,
        usdSofrOis: parsed.map((p) => ({ tenor: p.tenor, ratePct: p.value })),
      })
    } else {
      onChangeMarket({
        ...market,
        vndGovZero: parsed.map((p) => ({ tenor: p.tenor, ratePct: p.value })),
      })
    }

    setPasteNotice(`${parsed.length}개 테너가 반영되었습니다.`)
    setPasteText('')
    setShowPasteBox(false)
  }

  const handleAddRow = () => {
    const tenor = newTenor.trim().toUpperCase()
    const num = Number(newValue)
    if (!tenor || !Number.isFinite(num)) return

    if (subTab === 'fx') {
      onChangeMarket({
        ...market,
        fxForwardPoints: [...market.fxForwardPoints, { tenor, points: num }],
      })
    } else if (subTab === 'sofr') {
      onChangeMarket({
        ...market,
        usdSofrOis: [...market.usdSofrOis, { tenor, ratePct: num }],
      })
    } else {
      onChangeMarket({
        ...market,
        vndGovZero: [...market.vndGovZero, { tenor, ratePct: num }],
      })
    }
    setNewTenor('')
    setNewValue('')
  }

  const shockFields = [
    {
      id: `${uid}-shock-fx-spot`,
      label: 'FX Spot',
      unit: '%',
      step: '0.25',
      value: shocks.fxSpotPct,
      active: shocks.fxSpotPct !== 0,
      onChange: (val: number) => onChangeShocks({ ...shocks, fxSpotPct: val }),
    },
    {
      id: `${uid}-shock-fx-pts`,
      label: 'FX Fwd Points',
      unit: 'VND',
      step: '10',
      value: shocks.fxForwardPointsShift,
      active: shocks.fxForwardPointsShift !== 0,
      onChange: (val: number) =>
        onChangeShocks({ ...shocks, fxForwardPointsShift: val }),
    },
    {
      id: `${uid}-shock-sofr`,
      label: 'USD SOFR',
      unit: 'bp',
      step: '5',
      value: shocks.usdSofrBp,
      active: shocks.usdSofrBp !== 0,
      onChange: (val: number) => onChangeShocks({ ...shocks, usdSofrBp: val }),
    },
    {
      id: `${uid}-shock-vnd-zero`,
      label: 'VND Gov Zero',
      unit: 'bp',
      step: '5',
      value: shocks.vndGovZeroBp,
      active: shocks.vndGovZeroBp !== 0,
      onChange: (val: number) =>
        onChangeShocks({ ...shocks, vndGovZeroBp: val }),
    },
  ]

  return (
    <div className="space-y-5">
      {/* Scenario Shock Bar */}
      <section
        aria-label="시나리오 쇼크 설정"
        className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap
              className={`h-4 w-4 ${hasShock ? 'text-amber-500' : 'text-slate-400 dark:text-slate-500'}`}
            />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              시나리오 쇼크 (Scenario Shocks)
            </h2>
            {hasShock && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                쇼크 적용 중
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onChangeShocks({ ...shocks, usdSofrBp: shocks.usdSofrBp + 10 })
              }
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              SOFR +10bp
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeShocks({ ...shocks, usdSofrBp: shocks.usdSofrBp - 10 })
              }
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              SOFR -10bp
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeShocks({
                  ...shocks,
                  vndGovZeroBp: shocks.vndGovZeroBp + 10,
                })
              }
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              VND Zero +10bp
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeShocks({ ...shocks, fxSpotPct: shocks.fxSpotPct + 1 })
              }
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              FX +1%
            </button>
            <button
              type="button"
              disabled={!hasShock}
              onClick={() => onChangeShocks(DEFAULT_SCENARIO_SHOCKS)}
              className={`flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 ${
                hasShock
                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950'
                  : 'cursor-not-allowed border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-600'
              }`}
            >
              <RotateCcw className="h-3 w-3" />
              <span>초기화</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {shockFields.map((field) => (
            <div
              key={field.id}
              className={`rounded-lg border px-3 py-2 transition ${
                field.active
                  ? 'border-amber-300 bg-amber-50/70 dark:border-amber-700/70 dark:bg-amber-950/40'
                  : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-800/60'
              }`}
            >
              <label
                htmlFor={field.id}
                className={`block text-[11px] font-semibold ${
                  field.active
                    ? 'text-amber-800 dark:text-amber-300'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {field.label}
              </label>
              <div className="relative mt-0.5">
                <input
                  id={field.id}
                  type="number"
                  step={field.step}
                  value={field.value}
                  onChange={(e) => field.onChange(Number(e.target.value) || 0)}
                  className={`w-full bg-transparent pr-8 font-mono text-sm font-bold tabular-nums focus:outline-none ${
                    field.active
                      ? 'text-amber-950 dark:text-amber-200'
                      : 'text-slate-900 dark:text-slate-100'
                  }`}
                />
                <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  {field.unit}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Unified Market Data Workspace */}
      <section
        aria-label="시장데이터 커브 편집"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900">
          <div
            role="tablist"
            aria-label="시장데이터 커브 선택"
            className="flex flex-wrap items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/80"
          >
            {(
              [
                {
                  id: 'fx',
                  label: 'USD/VND FX & 스왑포인트',
                  count: market.fxForwardPoints.length,
                },
                {
                  id: 'sofr',
                  label: 'USD SOFR OIS 커브',
                  count: market.usdSofrOis.length,
                },
                {
                  id: 'vndZero',
                  label: 'VND 국채 제로 커브',
                  count: market.vndGovZero.length,
                },
              ] as { id: MarketSubTab; label: string; count: number }[]
            ).map((item) => {
              const isActive = subTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => {
                    setSubTab(item.id)
                    setPasteNotice(null)
                  }}
                  className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    isActive
                      ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                      isActive
                        ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                        : 'bg-slate-200/70 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {item.count}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-400">
              기준일{' '}
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {asofDate}
              </span>
            </span>
            <button
              type="button"
              aria-expanded={showPasteBox}
              onClick={() => setShowPasteBox((v) => !v)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                showPasteBox
                  ? 'border-indigo-300 bg-indigo-50 text-indigo-700 dark:border-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              <span>엑셀 붙여넣기</span>
            </button>
          </div>
        </div>

        {showPasteBox && (
          <div className="border-b border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <p className="mb-2 text-xs text-slate-600 dark:text-slate-400">
              엑셀에서{' '}
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                Tenor | 값
              </span>{' '}
              2열을 복사해 붙여넣으세요. (예:{' '}
              <span className="font-mono">
                {subTab === 'fx' ? '1M\t240' : '1Y\t5.54'}
              </span>
              )
            </p>
            <textarea
              rows={4}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={
                subTab === 'fx'
                  ? 'ON\t8\n1W\t60\n1M\t240\n3M\t720'
                  : '1Y\t5.54\n2Y\t5.20\n5Y\t4.55\n10Y\t4.32'
              }
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-indigo-700 dark:text-indigo-300">{pasteNotice}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowPasteBox(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                >
                  닫기
                </button>
                <button
                  type="button"
                  onClick={handleApplyPaste}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  테이블 덮어쓰기 적용
                </button>
              </div>
            </div>
          </div>
        )}

        {pasteNotice && !showPasteBox && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
            {pasteNotice}
          </div>
        )}

        <div className="grid grid-cols-1 divide-y divide-slate-200 dark:divide-slate-800 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Left: Anchor Input + Quote Table + Add Row */}
          <div className="flex flex-col p-4 lg:col-span-7">
            {subTab === 'fx' && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="flex items-center gap-3">
                  <label
                    htmlFor={`${uid}-fx-spot`}
                    className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    USD/VND Spot 환율
                  </label>
                  <input
                    id={`${uid}-fx-spot`}
                    type="number"
                    step="10"
                    value={market.fxSpotUsdVnd}
                    onChange={(e) =>
                      onChangeMarket({
                        ...market,
                        fxSpotUsdVnd: Number(e.target.value) || 0,
                      })
                    }
                    className="w-36 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm font-bold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                {shocks.fxSpotPct !== 0 && (
                  <div className="rounded-md bg-amber-100/80 px-2.5 py-1 text-xs font-medium text-amber-900 tabular-nums dark:bg-amber-950/70 dark:text-amber-300">
                    쇼크 반영 Spot:{' '}
                    <span className="font-mono font-bold">
                      {formatNumber(shockedSpot, 2)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {subTab === 'sofr' && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-800/50">
                <div className="flex items-center gap-3">
                  <label
                    htmlFor={`${uid}-sofr-1d`}
                    className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    USD SOFR 1D Deposit (%)
                  </label>
                  <input
                    id={`${uid}-sofr-1d`}
                    type="number"
                    step="0.01"
                    value={market.usdSofrDeposit1D}
                    onChange={(e) =>
                      onChangeMarket({
                        ...market,
                        usdSofrDeposit1D: Number(e.target.value) || 0,
                      })
                    }
                    className="w-32 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm font-bold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
                {shocks.usdSofrBp !== 0 && (
                  <div className="rounded-md bg-amber-100/80 px-2.5 py-1 text-xs font-medium text-amber-900 tabular-nums dark:bg-amber-950/70 dark:text-amber-300">
                    쇼크 반영 1D:{' '}
                    <span className="font-mono font-bold">
                      {(
                        market.usdSofrDeposit1D +
                        shocks.usdSofrBp / 100
                      ).toFixed(4)}
                      %
                    </span>
                  </div>
                )}
              </div>
            )}

            {subTab === 'vndZero' && (
              <div className="mb-3 rounded-lg border border-indigo-200 bg-indigo-50/80 px-3.5 py-2.5 text-xs text-indigo-900 dark:border-indigo-800/70 dark:bg-indigo-950/50 dark:text-indigo-200">
                포트폴리오에서 할인 기준 커브로{' '}
                <span className="font-mono font-bold">VND-GOV-ZERO</span>를
                선택한 VND 국채가 있을 때만 ORE 입력에 포함됩니다. (기본값{' '}
                <span className="font-mono font-semibold">VND-IN-USD</span>는 FX
                Forward 내재 커브 사용)
              </div>
            )}

            <div className="max-h-[420px] overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
              {subTab === 'fx' && (
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/90 dark:text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Tenor</th>
                      <th className="px-3 py-2 font-semibold">
                        Swap Points (VND)
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Outright
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Shocked
                      </th>
                      <th className="w-10 px-2 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-slate-800">
                    {market.fxForwardPoints.map((row, idx) => {
                      const outright = market.fxSpotUsdVnd + row.points
                      const shockedOutright =
                        shockedSpot + (row.points + shocks.fxForwardPointsShift)
                      return (
                        <tr
                          key={`${row.tenor}-${idx}`}
                          className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        >
                          <td className="px-3 py-1.5 font-mono font-semibold text-slate-800 dark:text-slate-200">
                            {row.tenor}
                          </td>
                          <td className="px-3 py-1.5">
                            <input
                              type="number"
                              step="1"
                              aria-label={`${row.tenor} 스왑포인트`}
                              value={row.points}
                              onChange={(e) => {
                                const val = Number(e.target.value) || 0
                                onChangeMarket({
                                  ...market,
                                  fxForwardPoints: market.fxForwardPoints.map(
                                    (q, i) =>
                                      i === idx ? { ...q, points: val } : q
                                  ),
                                })
                              }}
                              className="w-28 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                            />
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono text-slate-700 dark:text-slate-300">
                            {formatNumber(outright, 2)}
                          </td>
                          <td
                            className={`px-3 py-1.5 text-right font-mono ${
                              activeSubTabHasShock
                                ? 'font-semibold text-amber-800 dark:text-amber-300'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {formatNumber(shockedOutright, 2)}
                          </td>
                          <td className="px-2 py-1.5 text-right">
                            <button
                              type="button"
                              aria-label={`${row.tenor} 삭제`}
                              onClick={() =>
                                onChangeMarket({
                                  ...market,
                                  fxForwardPoints:
                                    market.fxForwardPoints.filter(
                                      (_, i) => i !== idx
                                    ),
                                })
                              }
                              className="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )}

              {subTab === 'sofr' && (
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/90 dark:text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Tenor</th>
                      <th className="px-3 py-2 font-semibold">OIS Rate (%)</th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Shocked (%)
                      </th>
                      <th className="w-10 px-2 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-slate-800">
                    {market.usdSofrOis.map((row, idx) => (
                      <tr
                        key={`${row.tenor}-${idx}`}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-3 py-1.5 font-mono font-semibold text-slate-800 dark:text-slate-200">
                          {row.tenor}
                        </td>
                        <td className="px-3 py-1.5">
                          <input
                            type="number"
                            step="0.01"
                            aria-label={`${row.tenor} OIS 금리`}
                            value={row.ratePct}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0
                              onChangeMarket({
                                ...market,
                                usdSofrOis: market.usdSofrOis.map((q, i) =>
                                  i === idx ? { ...q, ratePct: val } : q
                                ),
                              })
                            }}
                            className="w-28 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          />
                        </td>
                        <td
                          className={`px-3 py-1.5 text-right font-mono ${
                            activeSubTabHasShock
                              ? 'font-semibold text-amber-800 dark:text-amber-300'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {(row.ratePct + shocks.usdSofrBp / 100).toFixed(4)}%
                        </td>
                        <td className="px-2 py-1.5 text-right">
                          <button
                            type="button"
                            aria-label={`${row.tenor} 삭제`}
                            onClick={() =>
                              onChangeMarket({
                                ...market,
                                usdSofrOis: market.usdSofrOis.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {subTab === 'vndZero' && (
                <table className="w-full text-left text-xs">
                  <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-800 dark:bg-slate-800/90 dark:text-slate-400">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Tenor</th>
                      <th className="px-3 py-2 font-semibold">
                        Zero Rate (A365 Cont., %)
                      </th>
                      <th className="px-3 py-2 text-right font-semibold">
                        Shocked (%)
                      </th>
                      <th className="w-10 px-2 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums dark:divide-slate-800">
                    {market.vndGovZero.map((row, idx) => (
                      <tr
                        key={`${row.tenor}-${idx}`}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      >
                        <td className="px-3 py-1.5 font-mono font-semibold text-slate-800 dark:text-slate-200">
                          {row.tenor}
                        </td>
                        <td className="px-3 py-1.5">
                          <input
                            type="number"
                            step="0.05"
                            aria-label={`${row.tenor} 제로금리`}
                            value={row.ratePct}
                            onChange={(e) => {
                              const val = Number(e.target.value) || 0
                              onChangeMarket({
                                ...market,
                                vndGovZero: market.vndGovZero.map((q, i) =>
                                  i === idx ? { ...q, ratePct: val } : q
                                ),
                              })
                            }}
                            className="w-28 rounded-md border border-slate-300 bg-white px-2 py-1 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                          />
                        </td>
                        <td
                          className={`px-3 py-1.5 text-right font-mono ${
                            activeSubTabHasShock
                              ? 'font-semibold text-amber-800 dark:text-amber-300'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {(row.ratePct + shocks.vndGovZeroBp / 100).toFixed(4)}
                          %
                        </td>
                        <td className="px-2 py-1.5 text-right">
                          <button
                            type="button"
                            aria-label={`${row.tenor} 삭제`}
                            onClick={() =>
                              onChangeMarket({
                                ...market,
                                vndGovZero: market.vndGovZero.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="rounded-md p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Add Tenor Row */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <input
                type="text"
                aria-label="새 테너"
                placeholder="Tenor (예: 2Y)"
                spellCheck={false}
                autoCapitalize="characters"
                value={newTenor}
                onChange={(e) => setNewTenor(e.target.value)}
                className="w-28 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs uppercase text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <input
                type="number"
                step="0.01"
                aria-label="새 테너 값"
                placeholder={
                  subTab === 'fx' ? 'Points (예: 5500)' : '금리 % (예: 4.25)'
                }
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                className="w-44 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleAddRow}
                className="flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>테너 추가</span>
              </button>
            </div>
          </div>

          {/* Right: Live Curve Preview */}
          <div className="flex flex-col bg-slate-50/50 p-4 dark:bg-slate-900/40 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  커브 미리보기
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {subTab === 'fx'
                    ? 'USD/VND Outright 선물환율'
                    : subTab === 'sofr'
                      ? 'USD SOFR OIS 금리 커브 (%)'
                      : 'VND 국채 제로 금리 커브 (%)'}
                </p>
              </div>
              {activeSubTabHasShock && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  쇼크 비교 중
                </span>
              )}
            </div>

            <div className="mb-4 grid grid-cols-3 gap-2 rounded-lg border border-slate-200/80 bg-white p-2.5 text-xs tabular-nums dark:border-slate-800 dark:bg-slate-900">
              <div>
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  최단 ({firstPoint?.tenor || '-'})
                </p>
                <p className="mt-0.5 font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                  {firstPoint
                    ? subTab === 'fx'
                      ? formatNumber(firstPoint.base, 0)
                      : `${firstPoint.base.toFixed(2)}%`
                    : '-'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  최장 ({lastPoint?.tenor || '-'})
                </p>
                <p className="mt-0.5 font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                  {lastPoint
                    ? subTab === 'fx'
                      ? formatNumber(lastPoint.base, 0)
                      : `${lastPoint.base.toFixed(2)}%`
                    : '-'}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">테너 수</p>
                <p className="mt-0.5 font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                  {previewChartData.length}개
                </p>
              </div>
            </div>

            <div className="h-72 w-full rounded-lg border border-slate-200/80 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={previewChartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={isDark ? '#334155' : '#e2e8f0'}
                  />
                  <XAxis
                    dataKey="tenor"
                    tick={{ fontSize: 10, fill: isDark ? '#94a3b8' : '#64748b' }}
                    minTickGap={16}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: isDark ? '#94a3b8' : '#64748b' }}
                    domain={['auto', 'auto']}
                    width={54}
                    tickFormatter={(v) =>
                      subTab === 'fx'
                        ? formatNumber(Number(v), 0)
                        : `${Number(v).toFixed(2)}%`
                    }
                  />
                  <Tooltip
                    contentStyle={
                      isDark
                        ? {
                            backgroundColor: '#0f172a',
                            borderColor: '#334155',
                            color: '#f1f5f9',
                            borderRadius: '0.5rem',
                            fontSize: '12px',
                          }
                        : { borderRadius: '0.5rem', fontSize: '12px' }
                    }
                    labelStyle={isDark ? { color: '#cbd5e1' } : undefined}
                    formatter={(value: number) =>
                      subTab === 'fx'
                        ? `${formatNumber(Number(value), 2)} VND`
                        : `${Number(value).toFixed(4)}%`
                    }
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line
                    type="monotone"
                    dataKey="base"
                    name="기준 커브"
                    stroke={isDark ? '#818cf8' : '#4f46e5'}
                    strokeWidth={2}
                    dot={false}
                  />
                  {activeSubTabHasShock && (
                    <Line
                      type="monotone"
                      dataKey="shocked"
                      name="쇼크 반영"
                      stroke={isDark ? '#fbbf24' : '#d97706'}
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      dot={false}
                    />
                  )}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
