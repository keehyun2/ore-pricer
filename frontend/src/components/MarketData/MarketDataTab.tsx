import { useState } from 'react'
import { ClipboardPaste, Plus, RotateCcw, Trash2, Zap } from 'lucide-react'
import { DEFAULT_SCENARIO_SHOCKS } from '../../data/defaults'
import { parseTabularQuotes } from '../../lib/finance'
import { formatNumber } from '../../lib/format'
import type { MarketDataState, ScenarioShocks } from '../../types/ore'

interface MarketDataTabProps {
  market: MarketDataState
  shocks: ScenarioShocks
  asofDate: string
  onChangeMarket: (next: MarketDataState) => void
  onChangeShocks: (next: ScenarioShocks) => void
}

type MarketSubTab = 'fx' | 'sofr' | 'vndZero'

export function MarketDataTab({
  market,
  shocks,
  asofDate,
  onChangeMarket,
  onChangeShocks,
}: MarketDataTabProps) {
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

  const handleApplyPaste = () => {
    const parsed = parseTabularQuotes(pasteText)
    if (parsed.length === 0) {
      setPasteNotice('인식된 데이터가 없습니다. "Tenor[Tab]값" 형식으로 붙여넣으세요.')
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

  return (
    <div className="space-y-5">
      {/* Scenario Shock Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">
              시나리오 쇼크 (Scenario Shocks)
            </h2>
            {hasShock && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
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
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              SOFR +10bp
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeShocks({ ...shocks, usdSofrBp: shocks.usdSofrBp - 10 })
              }
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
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
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              VND Zero +10bp
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeShocks({ ...shocks, fxSpotPct: shocks.fxSpotPct + 1 })
              }
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
            >
              FX +1%
            </button>
            <button
              type="button"
              onClick={() => onChangeShocks(DEFAULT_SCENARIO_SHOCKS)}
              className="flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              <RotateCcw className="h-3 w-3" />
              <span>초기화</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <label className="block rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="block text-[11px] font-semibold text-slate-500">
              FX Spot (%)
            </span>
            <input
              type="number"
              step="0.25"
              value={shocks.fxSpotPct}
              onChange={(e) =>
                onChangeShocks({
                  ...shocks,
                  fxSpotPct: Number(e.target.value) || 0,
                })
              }
              className="mt-0.5 w-full bg-transparent font-mono text-sm font-semibold text-slate-900 focus:outline-none"
            />
          </label>
          <label className="block rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="block text-[11px] font-semibold text-slate-500">
              FX Fwd Points (VND)
            </span>
            <input
              type="number"
              step="10"
              value={shocks.fxForwardPointsShift}
              onChange={(e) =>
                onChangeShocks({
                  ...shocks,
                  fxForwardPointsShift: Number(e.target.value) || 0,
                })
              }
              className="mt-0.5 w-full bg-transparent font-mono text-sm font-semibold text-slate-900 focus:outline-none"
            />
          </label>
          <label className="block rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="block text-[11px] font-semibold text-slate-500">
              USD SOFR (bp)
            </span>
            <input
              type="number"
              step="5"
              value={shocks.usdSofrBp}
              onChange={(e) =>
                onChangeShocks({
                  ...shocks,
                  usdSofrBp: Number(e.target.value) || 0,
                })
              }
              className="mt-0.5 w-full bg-transparent font-mono text-sm font-semibold text-slate-900 focus:outline-none"
            />
          </label>
          <label className="block rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="block text-[11px] font-semibold text-slate-500">
              VND Gov Zero (bp)
            </span>
            <input
              type="number"
              step="5"
              value={shocks.vndGovZeroBp}
              onChange={(e) =>
                onChangeShocks({
                  ...shocks,
                  vndGovZeroBp: Number(e.target.value) || 0,
                })
              }
              className="mt-0.5 w-full bg-transparent font-mono text-sm font-semibold text-slate-900 focus:outline-none"
            />
          </label>
        </div>
      </div>

      {/* Market Data Section */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'fx', label: 'USD/VND FX & 스왑포인트' },
                { id: 'sofr', label: 'USD SOFR OIS 커브' },
                { id: 'vndZero', label: 'VND 국채 제로 커브' },
              ] as { id: MarketSubTab; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSubTab(item.id)
                  setPasteNotice(null)
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  subTab === item.id
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">
              기준일 자동 동기화:{' '}
              <span className="font-mono font-semibold text-slate-700">
                {asofDate}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setShowPasteBox((v) => !v)}
              className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              <span>엑셀 붙여넣기</span>
            </button>
          </div>
        </div>

        {showPasteBox && (
          <div className="border-b border-slate-200 bg-slate-50 p-4">
            <p className="mb-2 text-xs text-slate-600">
              엑셀에서 <span className="font-mono font-semibold">Tenor | 값</span>{' '}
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
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 font-mono text-xs focus:border-indigo-500 focus:outline-none"
            />
            <div className="mt-2 flex items-center justify-between">
              <span className="text-xs text-indigo-700">{pasteNotice}</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowPasteBox(false)}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600"
                >
                  닫기
                </button>
                <button
                  type="button"
                  onClick={handleApplyPaste}
                  className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  테이블 덮어쓰기 적용
                </button>
              </div>
            </div>
          </div>
        )}

        {pasteNotice && !showPasteBox && (
          <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
            {pasteNotice}
          </div>
        )}

        <div className="p-4">
          {subTab === 'fx' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    USD/VND Spot 환율 (FX/RATE/USD/VND)
                  </label>
                  <input
                    type="number"
                    step="10"
                    value={market.fxSpotUsdVnd}
                    onChange={(e) =>
                      onChangeMarket({
                        ...market,
                        fxSpotUsdVnd: Number(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-44 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm font-bold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                {shocks.fxSpotPct !== 0 && (
                  <div className="text-xs text-amber-800">
                    쇼크 반영 Spot:{' '}
                    <span className="font-mono font-bold">
                      {formatNumber(shockedSpot, 2)}
                    </span>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Tenor</th>
                      <th className="px-3 py-2 font-semibold">
                        Swap Points (VND)
                      </th>
                      <th className="px-3 py-2 font-semibold text-right">
                        Outright (Spot + Pts)
                      </th>
                      <th className="px-3 py-2 font-semibold text-right">
                        Shocked Outright
                      </th>
                      <th className="w-12 px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {market.fxForwardPoints.map((row, idx) => {
                      const outright = market.fxSpotUsdVnd + row.points
                      const shockedOutright =
                        shockedSpot + (row.points + shocks.fxForwardPointsShift)
                      return (
                        <tr key={`${row.tenor}-${idx}`} className="hover:bg-slate-50">
                          <td className="px-3 py-1.5 font-mono font-semibold text-slate-800">
                            {row.tenor}
                          </td>
                          <td className="px-3 py-1.5">
                            <input
                              type="number"
                              step="1"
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
                              className="w-32 rounded border border-slate-300 px-2 py-1 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono text-slate-700">
                            {formatNumber(outright, 2)}
                          </td>
                          <td className="px-3 py-1.5 text-right font-mono text-slate-600">
                            {formatNumber(shockedOutright, 2)}
                          </td>
                          <td className="px-3 py-1.5 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                onChangeMarket({
                                  ...market,
                                  fxForwardPoints: market.fxForwardPoints.filter(
                                    (_, i) => i !== idx
                                  ),
                                })
                              }
                              className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {subTab === 'sofr' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    USD SOFR 1D Deposit Rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={market.usdSofrDeposit1D}
                    onChange={(e) =>
                      onChangeMarket({
                        ...market,
                        usdSofrDeposit1D: Number(e.target.value) || 0,
                      })
                    }
                    className="mt-1 w-36 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm font-bold text-slate-900 tabular-nums focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                {shocks.usdSofrBp !== 0 && (
                  <div className="text-xs text-amber-800">
                    쇼크 반영 1D:{' '}
                    <span className="font-mono font-bold">
                      {(market.usdSofrDeposit1D + shocks.usdSofrBp / 100).toFixed(
                        4
                      )}
                      %
                    </span>
                  </div>
                )}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Tenor</th>
                      <th className="px-3 py-2 font-semibold">OIS Rate (%)</th>
                      <th className="px-3 py-2 font-semibold text-right">
                        Shocked Rate (%)
                      </th>
                      <th className="w-12 px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {market.usdSofrOis.map((row, idx) => (
                      <tr key={`${row.tenor}-${idx}`} className="hover:bg-slate-50">
                        <td className="px-3 py-1.5 font-mono font-semibold text-slate-800">
                          {row.tenor}
                        </td>
                        <td className="px-3 py-1.5">
                          <input
                            type="number"
                            step="0.01"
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
                            className="w-32 rounded border border-slate-300 px-2 py-1 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-1.5 text-right font-mono text-slate-600">
                          {(row.ratePct + shocks.usdSofrBp / 100).toFixed(4)}%
                        </td>
                        <td className="px-3 py-1.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              onChangeMarket({
                                ...market,
                                usdSofrOis: market.usdSofrOis.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {subTab === 'vndZero' && (
            <div className="space-y-4">
              <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-3.5 py-2.5 text-xs text-indigo-900">
                이 커브는 포트폴리오에서 할인 기준 커브로{' '}
                <span className="font-mono font-bold">VND-GOV-ZERO</span>를 선택한
                VND 국채가 있을 때만 ORE 입력에 포함됩니다. (기본값{' '}
                <span className="font-mono font-semibold">VND-IN-USD</span> 사용
                시 FX Forward 내재 커브로 할인됩니다.)
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                    <tr>
                      <th className="px-3 py-2 font-semibold">Tenor</th>
                      <th className="px-3 py-2 font-semibold">
                        Zero Rate (A365 Continuous, %)
                      </th>
                      <th className="px-3 py-2 font-semibold text-right">
                        Shocked Rate (%)
                      </th>
                      <th className="w-12 px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {market.vndGovZero.map((row, idx) => (
                      <tr key={`${row.tenor}-${idx}`} className="hover:bg-slate-50">
                        <td className="px-3 py-1.5 font-mono font-semibold text-slate-800">
                          {row.tenor}
                        </td>
                        <td className="px-3 py-1.5">
                          <input
                            type="number"
                            step="0.05"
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
                            className="w-32 rounded border border-slate-300 px-2 py-1 font-mono text-xs focus:border-indigo-500 focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-1.5 text-right font-mono text-slate-600">
                          {(row.ratePct + shocks.vndGovZeroBp / 100).toFixed(4)}%
                        </td>
                        <td className="px-3 py-1.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              onChangeMarket({
                                ...market,
                                vndGovZero: market.vndGovZero.filter(
                                  (_, i) => i !== idx
                                ),
                              })
                            }
                            className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Add Tenor Row */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <input
              type="text"
              placeholder="Tenor (예: 2Y)"
              value={newTenor}
              onChange={(e) => setNewTenor(e.target.value)}
              className="w-28 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs uppercase focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="number"
              step="0.01"
              placeholder={subTab === 'fx' ? 'Points (예: 5500)' : '금리 % (예: 4.25)'}
              value={newValue}
              onChange={(e) => setNewValue(e.target.value)}
              className="w-36 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono text-xs focus:border-indigo-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={handleAddRow}
              className="flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>테너 추가</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
