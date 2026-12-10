import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Download, Play, TrendingUp } from 'lucide-react'
import {
  computeBondAnalytics,
  computeFxForwardAnalytics,
  computeZeroRatePct,
  diffDaysIso,
  exportToCsv,
} from '../../lib/finance'
import {
  formatCurrency,
  formatNumber,
  formatPercent,
  formatSignedCurrency,
} from '../../lib/format'
import type {
  Currency,
  FxForwardTrade,
  ScenarioShocks,
  Trade,
  V2ValuateResponse,
  VndBondTrade,
} from '../../types/ore'

interface ResultsTabProps {
  response: V2ValuateResponse | null
  previousResponse: V2ValuateResponse | null
  trades: Trade[]
  asofDate: string
  baseCurrency: Currency
  spotUsdVnd: number
  shocks: ScenarioShocks
  onRunValuation: () => void
  onOpenLogs: () => void
}

const CURVE_COLORS = ['#4f46e5', '#059669', '#d97706', '#e11d48', '#0284c7']

export function ResultsTab({
  response,
  previousResponse,
  trades,
  asofDate,
  baseCurrency,
  spotUsdVnd,
  shocks,
  onRunValuation,
  onOpenLogs,
}: ResultsTabProps) {
  const [selectedTradeId, setSelectedTradeId] = useState<string>('')
  const [flowFilterTradeId, setFlowFilterTradeId] = useState<string>('ALL')
  const [flowView, setFlowView] = useState<'table' | 'chart'>('table')
  const [curveMetric, setCurveMetric] = useState<'zero' | 'df'>('zero')
  const [curveMaxYears, setCurveMaxYears] = useState<number>(10)

  const results = response?.results
  const npvRows = results?.npv ?? []
  const flowRows = results?.flows ?? []
  const curves = results?.curves
  const activeTradeCount = trades.filter((t) => t.enabled).length

  const activeTradeMap = useMemo(() => {
    const map = new Map<string, Trade>()
    for (const t of trades) {
      map.set(t.id, t)
    }
    return map
  }, [trades])

  const selectedNpvRow =
    npvRows.find((r) => r.tradeId === selectedTradeId) || npvRows[0] || null

  const totalNpvBase = useMemo(
    () => npvRows.reduce((sum, r) => sum + r.npvBase, 0),
    [npvRows]
  )

  const prevTotalNpvBase = useMemo(() => {
    if (!previousResponse?.success || !previousResponse.results) return null
    return previousResponse.results.npv.reduce((sum, r) => sum + r.npvBase, 0)
  }, [previousResponse])

  const deltaNpvBase =
    prevTotalNpvBase !== null ? totalNpvBase - prevTotalNpvBase : null

  const altTotalNpv =
    spotUsdVnd > 0
      ? baseCurrency === 'VND'
        ? totalNpvBase / spotUsdVnd
        : totalNpvBase * spotUsdVnd
      : null
  const altCurrency: Currency = baseCurrency === 'VND' ? 'USD' : 'VND'

  const filteredFlows = useMemo(() => {
    if (flowFilterTradeId === 'ALL') return flowRows
    return flowRows.filter((f) => f.tradeId === flowFilterTradeId)
  }, [flowRows, flowFilterTradeId])

  const flowChartData = useMemo(() => {
    const grouped = new Map<
      string,
      { date: string; inflow: number; outflow: number; net: number }
    >()
    for (const f of filteredFlows) {
      const pv = f.presentValueBase ?? f.amount
      const prev = grouped.get(f.payDate) || {
        date: f.payDate,
        inflow: 0,
        outflow: 0,
        net: 0,
      }
      if (pv >= 0) prev.inflow += pv
      else prev.outflow += pv
      prev.net += pv
      grouped.set(f.payDate, prev)
    }
    return Array.from(grouped.values()).sort((a, b) =>
      a.date.localeCompare(b.date)
    )
  }, [filteredFlows])

  // curves.csv 의 'VND'(할인커브)와 'VND-IN-USD'(yield 커브)는 todaysmarket 매핑상
  // 동일한 커브라 값이 완전히 같다. 같은 값이면 뒤에 그려진 선이 앞선 선을 가려
  // 하나만 보이므로, 값이 동일한 커브는 한 줄로 합치고 범례에 이름을 함께 표기한다.
  const displayCurves = useMemo(() => {
    if (!curves) return [] as { key: string; label: string; color: string }[]
    const groups: { key: string; names: string[] }[] = []
    for (const name of curves.curveNames) {
      const dup = groups.find((g) =>
        curves.points.every((pt) => {
          const a = pt.values[g.key]
          const b = pt.values[name]
          if (a === undefined || b === undefined) return a === b
          return Math.abs(a - b) < 1e-12
        })
      )
      if (dup) dup.names.push(name)
      else groups.push({ key: name, names: [name] })
    }
    return groups.map((g, idx) => ({
      key: g.key,
      label: g.names.join(' = '),
      color: CURVE_COLORS[idx % CURVE_COLORS.length],
    }))
  }, [curves])

  const curveChartData = useMemo(() => {
    if (!curves || curves.points.length === 0) return []
    const maxDays = curveMaxYears * 365
    return curves.points
      .filter((pt) => {
        const days = diffDaysIso(asofDate, pt.date)
        return Number.isFinite(days) && days > 0 && days <= maxDays
      })
      .map((pt) => {
        const days = diffDaysIso(asofDate, pt.date)
        const years = Number((days / 365).toFixed(2))
        const row: Record<string, string | number | null> = {
          tenor: pt.tenor,
          date: pt.date,
          years,
        }
        for (const name of curves.curveNames) {
          const df = pt.values[name]
          if (df === undefined) {
            row[name] = null
          } else if (curveMetric === 'df') {
            row[name] = df
          } else {
            const z = computeZeroRatePct(df, asofDate, pt.date)
            row[name] = z !== null ? Number(z.toFixed(4)) : null
          }
        }
        return row
      })
  }, [curves, curveMaxYears, curveMetric, asofDate])

  if (!response) {
    return (
      <section
        aria-label="평가 결과 대기 상태"
        className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-sm"
      >
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <TrendingUp className="h-6 w-6" />
        </div>
        <h3 className="text-base font-bold text-slate-900">
          아직 실행된 평가 결과가 없습니다
        </h3>
        <p className="mt-1 max-w-md text-xs text-slate-500">
          포트폴리오와 시장데이터 설정이 완료되면 아래 버튼 또는 상단의 평가
          실행 버튼(Ctrl+Enter)으로 ORE 평가를 시작하세요.
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs tabular-nums">
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">
            활성 거래 <span className="font-mono font-bold">{activeTradeCount}건</span>
          </span>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">
            평가기준일 <span className="font-mono font-bold">{asofDate}</span>
          </span>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-700">
            기준통화 <span className="font-mono font-bold">{baseCurrency}</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onRunValuation}
          disabled={activeTradeCount === 0}
          className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>지금 평가 실행 ({activeTradeCount})</span>
        </button>
      </section>
    )
  }

  if (!response.success || !results) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 shadow-sm">
        <h3 className="text-base font-bold text-rose-900">ORE 평가 실패</h3>
        <p className="mt-1 text-sm text-rose-800">
          {response.error || '알 수 없는 오류가 발생했습니다.'}
        </p>
        <button
          type="button"
          onClick={onOpenLogs}
          className="mt-4 rounded-lg bg-rose-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          XML 및 ORE 실행 로그 확인
        </button>
      </div>
    )
  }

  const selectedTradeDef = selectedNpvRow
    ? activeTradeMap.get(selectedNpvRow.tradeId)
    : undefined
  const selectedFlows = selectedNpvRow
    ? flowRows.filter((f) => f.tradeId === selectedNpvRow.tradeId)
    : []

  const hasShock =
    shocks.fxSpotPct !== 0 ||
    shocks.fxForwardPointsShift !== 0 ||
    shocks.usdSofrBp !== 0 ||
    shocks.vndGovZeroBp !== 0

  return (
    <div className="space-y-5">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:col-span-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500">
              총 포트폴리오 NPV ({baseCurrency})
            </span>
            {hasShock && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                시나리오 쇼크 반영
              </span>
            )}
          </div>
          <div
            className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${
              totalNpvBase >= 0 ? 'text-emerald-700' : 'text-rose-700'
            }`}
          >
            {formatCurrency(totalNpvBase, baseCurrency)}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs text-slate-500 tabular-nums">
            {altTotalNpv !== null && (
              <span>
                환산 참고: {formatCurrency(altTotalNpv, altCurrency)}
              </span>
            )}
            {deltaNpvBase !== null && (
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                  deltaNpvBase >= 0
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                직전 대비 Δ {formatSignedCurrency(deltaNpvBase, baseCurrency)}
              </span>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">
            평가 거래 수 / 현금흐름
          </span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {npvRows.length}건
          </div>
          <p className="mt-1.5 text-xs text-slate-500 tabular-nums">
            현금흐름 {flowRows.length}행 · 커브 {curves?.curveNames.length ?? 0}개
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">
            엔진 실행 시간
          </span>
          <div className="mt-1.5 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {response.durationMs} ms
          </div>
          <button
            type="button"
            onClick={onOpenLogs}
            className="mt-1.5 text-xs font-semibold text-indigo-600 transition hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            생성된 XML &amp; 로그 보기 →
          </button>
        </div>
      </div>

      {/* Unified Split Card: Trade NPV Table + Selected Trade Analytics */}
      <section
        aria-label="거래별 NPV 및 상세 지표"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">거래별 NPV</h3>
                <p className="text-[11px] text-slate-500">
                  행을 클릭하면 우측에 상세 분석 지표가 표시됩니다
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  exportToCsv(
                    `ore-npv-${asofDate}.csv`,
                    [
                      'TradeId',
                      'TradeType',
                      'Maturity',
                      'Notional',
                      'NotionalCurrency',
                      'NPV',
                      'NpvCurrency',
                      'NPV(Base)',
                      'BaseCurrency',
                    ],
                    npvRows.map((r) => [
                      r.tradeId,
                      r.tradeType,
                      r.maturity,
                      r.notional,
                      r.notionalCurrency,
                      r.npv,
                      r.npvCurrency,
                      r.npvBase,
                      r.baseCurrency,
                    ])
                  )
                }
                className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                <Download className="h-3.5 w-3.5" />
                <span>CSV</span>
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Trade ID</th>
                    <th className="px-3 py-2 font-semibold">유형</th>
                    <th className="px-3 py-2 font-semibold">만기일</th>
                    <th className="px-3 py-2 text-right font-semibold">명목금액</th>
                    <th className="px-3 py-2 text-right font-semibold">
                      거래통화 NPV
                    </th>
                    <th className="px-3 py-2 text-right font-semibold">
                      기준통화 NPV ({baseCurrency})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 tabular-nums">
                  {npvRows.map((row) => {
                    const isSelected = selectedNpvRow?.tradeId === row.tradeId
                    return (
                      <tr
                        key={row.tradeId}
                        onClick={() => setSelectedTradeId(row.tradeId)}
                        className={`cursor-pointer border-l-[3px] transition ${
                          isSelected
                            ? 'border-l-indigo-600 bg-indigo-50/50'
                            : 'border-l-transparent hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-3 py-2.5 font-mono font-semibold text-slate-900">
                          {row.tradeId}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              row.tradeType === 'FxForward'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-indigo-100 text-indigo-800'
                            }`}
                          >
                            {row.tradeType}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-slate-600">
                          {row.maturity}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-slate-700">
                          {formatCurrency(row.notional, row.notionalCurrency)}
                        </td>
                        <td
                          className={`px-3 py-2.5 text-right font-mono font-semibold ${
                            row.npv >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {formatCurrency(row.npv, row.npvCurrency)}
                        </td>
                        <td
                          className={`px-3 py-2.5 text-right font-mono font-bold ${
                            row.npvBase >= 0 ? 'text-emerald-700' : 'text-rose-700'
                          }`}
                        >
                          {formatCurrency(row.npvBase, row.baseCurrency)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Selected Trade Analytics Pane */}
          <div className="bg-slate-50/50 p-4 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900">
                선택 거래 상세 지표
              </h3>
              <span className="rounded bg-white px-2 py-0.5 font-mono text-xs font-semibold text-indigo-700 ring-1 ring-slate-200">
                {selectedNpvRow?.tradeId || '-'}
              </span>
            </div>

            {selectedNpvRow?.tradeType === 'Bond' &&
              (() => {
                const analytics = computeBondAnalytics(
                  selectedNpvRow,
                  selectedFlows,
                  selectedTradeDef as VndBondTrade | undefined
                )
                return (
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-xs tabular-nums">
                    <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                      <dt className="text-slate-500">Dirty Price (NPV)</dt>
                      <dd className="mt-1 font-mono text-sm font-bold text-slate-900">
                        {formatCurrency(
                          analytics.dirtyPrice,
                          selectedNpvRow.npvCurrency
                        )}
                      </dd>
                      <dd className="text-[11px] text-slate-500">
                        액면 대비 {formatPercent(analytics.dirtyPricePct, 4)}
                      </dd>
                    </div>
                    <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                      <dt className="text-slate-500">경과이자 (Accrued)</dt>
                      <dd className="mt-1 font-mono text-sm font-bold text-slate-900">
                        {formatCurrency(
                          analytics.accruedInterest,
                          selectedNpvRow.npvCurrency
                        )}
                      </dd>
                    </div>
                    <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/70 p-3">
                      <dt className="text-indigo-700">Clean Price</dt>
                      <dd className="mt-1 font-mono text-sm font-bold text-indigo-900">
                        {formatCurrency(
                          analytics.cleanPrice,
                          selectedNpvRow.npvCurrency
                        )}
                      </dd>
                    </div>
                    <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/70 p-3">
                      <dt className="text-indigo-700">Clean Price (% of Par)</dt>
                      <dd className="mt-1 font-mono text-sm font-bold text-indigo-900">
                        {formatPercent(analytics.cleanPricePct, 4)}
                      </dd>
                    </div>
                  </dl>
                )
              })()}

            {selectedNpvRow?.tradeType === 'FxForward' &&
              (() => {
                const fxAnalytics = computeFxForwardAnalytics(
                  selectedNpvRow,
                  selectedFlows,
                  selectedTradeDef as FxForwardTrade | undefined,
                  spotUsdVnd * (1 + shocks.fxSpotPct / 100),
                  asofDate
                )
                return (
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-xs tabular-nums">
                    <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                      <dt className="text-slate-500">약정 선물환율</dt>
                      <dd className="mt-1 font-mono text-sm font-bold text-slate-900">
                        {formatNumber(fxAnalytics.contractRate, 2)} VND
                      </dd>
                      <dd className="text-[11px] text-slate-500">
                        {fxAnalytics.directionLabel}
                      </dd>
                    </div>
                    <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                      <dt className="text-slate-500">이론 선물환율 (Implied)</dt>
                      <dd className="mt-1 font-mono text-sm font-bold text-slate-900">
                        {formatNumber(fxAnalytics.impliedForwardRate, 2)} VND
                      </dd>
                      <dd className="text-[11px] text-slate-500">
                        잔존 {fxAnalytics.remainingDays ?? '-'}일
                      </dd>
                    </div>
                    <div className="rounded-lg border border-emerald-200/80 bg-emerald-50/70 p-3">
                      <dt className="text-emerald-800">
                        환율 스프레드 (이론 - 약정)
                      </dt>
                      <dd className="mt-1 font-mono text-sm font-bold text-emerald-900">
                        {fxAnalytics.forwardPointsDiff !== null
                          ? `${fxAnalytics.forwardPointsDiff >= 0 ? '+' : ''}${formatNumber(
                              fxAnalytics.forwardPointsDiff,
                              2
                            )} VND`
                          : '-'}
                      </dd>
                    </div>
                    <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                      <dt className="text-slate-500">계약 명목</dt>
                      <dd className="mt-1 font-mono text-xs font-bold text-slate-900">
                        {formatCurrency(fxAnalytics.usdNotional, 'USD')}
                      </dd>
                      <dd className="font-mono text-[11px] text-slate-500">
                        {formatCurrency(fxAnalytics.vndNotional, 'VND')}
                      </dd>
                    </div>
                  </dl>
                )
              })()}
          </div>
        </div>
      </section>

      {/* Yield Curve Chart */}
      {curves && curves.curveNames.length > 0 && (
        <section
          aria-label="부트스트랩 할인 커브"
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                부트스트랩 할인 커브 (curves.csv)
              </h3>
              <p className="text-xs text-slate-500">
                커브: {curves.curveNames.join(', ')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div
                role="group"
                aria-label="커브 지표 선택"
                className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs"
              >
                <button
                  type="button"
                  aria-pressed={curveMetric === 'zero'}
                  onClick={() => setCurveMetric('zero')}
                  className={`rounded-md px-2.5 py-1 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    curveMetric === 'zero'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Zero Rate (%)
                </button>
                <button
                  type="button"
                  aria-pressed={curveMetric === 'df'}
                  onClick={() => setCurveMetric('df')}
                  className={`rounded-md px-2.5 py-1 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                    curveMetric === 'df'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Discount Factor
                </button>
              </div>
              <div
                role="group"
                aria-label="커브 최대 만기 선택"
                className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs"
              >
                {[2, 5, 10, 20].map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    aria-pressed={curveMaxYears === yr}
                    onClick={() => setCurveMaxYears(yr)}
                    className={`rounded-md px-2 py-1 font-mono font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                      curveMaxYears === yr
                        ? 'bg-white text-indigo-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {yr}Y
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={curveChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis
                  dataKey="tenor"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  minTickGap={20}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  domain={['auto', 'auto']}
                  tickFormatter={(v) =>
                    curveMetric === 'zero'
                      ? `${Number(v).toFixed(2)}%`
                      : Number(v).toFixed(3)
                  }
                />
                <Tooltip
                  formatter={(value: number) =>
                    curveMetric === 'zero'
                      ? `${Number(value).toFixed(4)}%`
                      : Number(value).toFixed(6)
                  }
                  labelFormatter={(label, payload) => {
                    const p = payload?.[0]?.payload as
                      | { date?: string }
                      | undefined
                    return `${label}${p?.date ? ` (${p.date})` : ''}`
                  }}
                />
                <Legend />
                {displayCurves.map((c) => (
                  <Line
                    key={c.key}
                    type="monotone"
                    dataKey={c.key}
                    name={c.label}
                    stroke={c.color}
                    strokeWidth={2}
                    dot={false}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Cashflow Schedule */}
      <section
        aria-label="현금흐름 스케줄"
        className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-3">
            <h3 className="text-sm font-bold text-slate-900">
              현금흐름 스케줄 (flows.csv)
            </h3>
            <select
              aria-label="현금흐름 거래 필터"
              value={flowFilterTradeId}
              onChange={(e) => setFlowFilterTradeId(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="ALL">전체 거래 ({flowRows.length}행)</option>
              {npvRows.map((r) => (
                <option key={r.tradeId} value={r.tradeId}>
                  {r.tradeId}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="group"
              aria-label="현금흐름 보기 방식"
              className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs"
            >
              <button
                type="button"
                aria-pressed={flowView === 'table'}
                onClick={() => setFlowView('table')}
                className={`rounded-md px-2.5 py-1 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  flowView === 'table'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                테이블
              </button>
              <button
                type="button"
                aria-pressed={flowView === 'chart'}
                onClick={() => setFlowView('chart')}
                className={`rounded-md px-2.5 py-1 font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
                  flowView === 'chart'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                차트
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  `ore-cashflows-${asofDate}.csv`,
                  [
                    'TradeId',
                    'PayDate',
                    'LegNo',
                    'FlowType',
                    'Amount',
                    'Currency',
                    'Coupon',
                    'AccruedAmount',
                    'DiscountFactor',
                    'PresentValue',
                    'PresentValue(Base)',
                    'BaseCurrency',
                  ],
                  filteredFlows.map((f) => [
                    f.tradeId,
                    f.payDate,
                    f.legNo,
                    f.flowType,
                    f.amount,
                    f.currency,
                    f.coupon ?? '',
                    f.accruedAmount ?? '',
                    f.discountFactor ?? '',
                    f.presentValue ?? '',
                    f.presentValueBase ?? '',
                    f.baseCurrency,
                  ])
                )
              }
              className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <Download className="h-3.5 w-3.5" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        {flowView === 'chart' ? (
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={flowChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip
                  formatter={(v: number) =>
                    formatCurrency(Number(v), baseCurrency)
                  }
                />
                <Legend />
                <Bar dataKey="inflow" name="유입 PV" fill="#10b981" />
                <Bar dataKey="outflow" name="유출 PV" fill="#f43f5e" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="max-h-96 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="px-3 py-2 font-semibold">Trade ID</th>
                  <th className="px-3 py-2 font-semibold">지급일</th>
                  <th className="px-3 py-2 font-semibold">Leg</th>
                  <th className="px-3 py-2 font-semibold">유형</th>
                  <th className="px-3 py-2 text-right font-semibold">금액</th>
                  <th className="px-3 py-2 text-right font-semibold">금리</th>
                  <th className="px-3 py-2 text-right font-semibold">경과이자</th>
                  <th className="px-3 py-2 text-right font-semibold">DF</th>
                  <th className="px-3 py-2 text-right font-semibold">
                    PV ({baseCurrency})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {filteredFlows.map((f, idx) => (
                  <tr
                    key={`${f.tradeId}-${f.legNo}-${f.cashflowNo}-${idx}`}
                    className="hover:bg-slate-50"
                  >
                    <td className="px-3 py-1.5 font-mono font-medium text-slate-800">
                      {f.tradeId}
                    </td>
                    <td className="px-3 py-1.5 font-mono text-slate-600">
                      {f.payDate}
                    </td>
                    <td className="px-3 py-1.5 font-mono text-slate-500">
                      {f.legNo}
                    </td>
                    <td className="px-3 py-1.5 text-slate-700">{f.flowType}</td>
                    <td
                      className={`px-3 py-1.5 text-right font-mono font-medium ${
                        f.amount >= 0 ? 'text-slate-900' : 'text-rose-700'
                      }`}
                    >
                      {formatCurrency(f.amount, f.currency)}
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono text-slate-600">
                      {f.coupon !== undefined
                        ? `${(f.coupon * 100).toFixed(2)}%`
                        : '-'}
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono text-slate-600">
                      {f.accruedAmount !== undefined
                        ? formatCurrency(f.accruedAmount, f.currency)
                        : '-'}
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono text-slate-600">
                      {f.discountFactor !== undefined
                        ? f.discountFactor.toFixed(6)
                        : '-'}
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono font-semibold text-slate-900">
                      {f.presentValueBase !== undefined
                        ? formatCurrency(f.presentValueBase, f.baseCurrency)
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
