import type {
  FxForwardTrade,
  V2CashflowRow,
  V2NPVRow,
  VndBondTrade,
} from '../types/ore'

const MS_PER_DAY = 24 * 60 * 60 * 1000

export function parseIsoDateUTC(isoDate: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return Number.NaN
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  return Date.UTC(year, month - 1, day)
}

export function diffDaysIso(fromDate: string, toDate: string): number {
  const fromMs = parseIsoDateUTC(fromDate)
  const toMs = parseIsoDateUTC(toDate)
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return Number.NaN
  return Math.round((toMs - fromMs) / MS_PER_DAY)
}

/**
 * Computes continuous zero rate in percentage from discount factor using ACT/365.
 * Returns null if df <= 0 or pointDate <= asofDate.
 */
export function computeZeroRatePct(
  df: number,
  asofDate: string,
  pointDate: string
): number | null {
  if (!Number.isFinite(df) || df <= 0) return null
  const days = diffDaysIso(asofDate, pointDate)
  if (!Number.isFinite(days) || days <= 0) return null
  const t = days / 365
  return (-Math.log(df) / t) * 100
}

export interface BondAnalytics {
  dirtyPrice: number
  accruedInterest: number
  cleanPrice: number
  dirtyPricePct: number
  cleanPricePct: number
  notional: number
}

export function computeBondAnalytics(
  npvRow: V2NPVRow,
  tradeFlows: V2CashflowRow[],
  trade?: VndBondTrade
): BondAnalytics {
  const dirtyPrice = npvRow.npv
  const accruedInterest = tradeFlows.reduce(
    (sum, f) => sum + (f.accruedAmount ?? 0),
    0
  )
  const cleanPrice = dirtyPrice - accruedInterest
  const notional =
    npvRow.notional > 0 ? npvRow.notional : (trade?.notional ?? 0)
  const dirtyPricePct = notional > 0 ? (dirtyPrice / notional) * 100 : 0
  const cleanPricePct = notional > 0 ? (cleanPrice / notional) * 100 : 0

  return {
    dirtyPrice,
    accruedInterest,
    cleanPrice,
    dirtyPricePct,
    cleanPricePct,
    notional,
  }
}

export interface FxForwardAnalytics {
  contractRate: number | null // VND per 1 USD
  impliedForwardRate: number | null // VND per 1 USD
  forwardPointsDiff: number | null // implied - contract (or contract - spot)
  remainingDays: number | null
  usdNotional: number
  vndNotional: number
  directionLabel: string
}

export function computeFxForwardAnalytics(
  npvRow: V2NPVRow,
  tradeFlows: V2CashflowRow[],
  trade: FxForwardTrade | undefined,
  spotUsdVnd: number,
  asofDate: string
): FxForwardAnalytics {
  let usdNotional = 0
  let vndNotional = 0
  let directionLabel = 'USD/VND'

  if (trade) {
    if (trade.boughtCurrency === 'USD' && trade.soldCurrency === 'VND') {
      usdNotional = trade.boughtAmount
      vndNotional = trade.soldAmount
      directionLabel = 'USD 매수 / VND 매도'
    } else if (trade.boughtCurrency === 'VND' && trade.soldCurrency === 'USD') {
      vndNotional = trade.boughtAmount
      usdNotional = trade.soldAmount
      directionLabel = 'VND 매수 / USD 매도'
    }
  } else {
    const vndLeg = tradeFlows.find((f) => f.currency === 'VND')
    const usdLeg = tradeFlows.find((f) => f.currency === 'USD')
    if (vndLeg) vndNotional = Math.abs(vndLeg.amount)
    if (usdLeg) usdNotional = Math.abs(usdLeg.amount)
  }

  const contractRate = usdNotional > 0 ? vndNotional / usdNotional : null

  const vndLeg = tradeFlows.find((f) => f.currency === 'VND')
  const usdLeg = tradeFlows.find((f) => f.currency === 'USD')
  const dfVnd = vndLeg?.discountFactor
  const dfUsd = usdLeg?.discountFactor

  let impliedForwardRate: number | null = null
  if (
    spotUsdVnd > 0 &&
    dfVnd !== undefined &&
    dfUsd !== undefined &&
    dfVnd > 0 &&
    dfUsd > 0
  ) {
    // Covered Interest Rate Parity: F = S * DF_USD / DF_VND
    impliedForwardRate = spotUsdVnd * (dfUsd / dfVnd)
  }

  const forwardPointsDiff =
    contractRate !== null && impliedForwardRate !== null
      ? impliedForwardRate - contractRate
      : null

  const maturityDate = npvRow.maturity || trade?.valueDate || ''
  const rawDays = maturityDate ? diffDaysIso(asofDate, maturityDate) : Number.NaN
  const remainingDays = Number.isFinite(rawDays) ? rawDays : null

  return {
    contractRate,
    impliedForwardRate,
    forwardPointsDiff,
    remainingDays,
    usdNotional,
    vndNotional,
    directionLabel,
  }
}

export function formatLocalIsoDate(date: Date): string {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

export function adjustWeekendDate(
  isoDate: string,
  direction: 'preceding' | 'following' = 'preceding'
): string {
  const ms = parseIsoDateUTC(isoDate)
  if (!Number.isFinite(ms)) return isoDate
  const d = new Date(ms)
  const dow = d.getUTCDay()
  if (dow === 6) {
    d.setUTCDate(d.getUTCDate() + (direction === 'preceding' ? -1 : 2))
  } else if (dow === 0) {
    d.setUTCDate(d.getUTCDate() + (direction === 'preceding' ? -2 : 1))
  } else {
    return isoDate
  }
  const yyyy = d.getUTCFullYear()
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(d.getUTCDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

export function getTodayBusinessDate(now: Date = new Date()): string {
  return adjustWeekendDate(formatLocalIsoDate(now), 'preceding')
}

export function addTenorToDate(isoDate: string, tenor: string): string {
  const startMs = parseIsoDateUTC(isoDate)
  if (!Number.isFinite(startMs)) return isoDate
  const d = new Date(startMs)
  const match = /^(\d+)([DWMY])$/i.exec(tenor.trim())
  if (!match) return isoDate

  const qty = Number(match[1])
  const unit = match[2].toUpperCase()

  if (unit === 'D') {
    d.setUTCDate(d.getUTCDate() + qty)
  } else if (unit === 'W') {
    d.setUTCDate(d.getUTCDate() + qty * 7)
  } else if (unit === 'M') {
    d.setUTCMonth(d.getUTCMonth() + qty)
  } else if (unit === 'Y') {
    d.setUTCFullYear(d.getUTCFullYear() + qty)
  }

  const yyyy = d.getUTCFullYear()
  const mm = String(d.getUTCMonth() + 1).padStart(2, '0')
  const dd = String(d.getUTCDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

export interface ParsedTabularQuote {
  tenor: string
  value: number
}

/**
 * Parses Excel/TSV/CSV clipboard text (two columns: Tenor and numeric value).
 */
export function parseTabularQuotes(text: string): ParsedTabularQuote[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)

  const parsed: ParsedTabularQuote[] = []
  for (const line of lines) {
    const parts = line.split(/[\t,;]+|\s{2,}|\s+/).filter(Boolean)
    if (parts.length < 2) continue
    const tenor = parts[0].trim().toUpperCase()
    const rawNum = parts[1].replace(/,/g, '').replace(/%$/, '').trim()
    const value = Number(rawNum)
    if (!Number.isFinite(value)) continue
    // Skip header rows like "Tenor Rate"
    if (tenor === 'TENOR' || tenor === '#TENOR') continue
    parsed.push({ tenor, value })
  }
  return parsed
}

/**
 * Parses clipboard text containing ISO dates (YYYY-MM-DD, YYYY/MM/DD, or YYYYMMDD)
 * separated by newlines, tabs, commas, or spaces. Returns sorted, deduplicated YYYY-MM-DD strings.
 */
export function parseHolidayDates(text: string): string[] {
  const tokens = text
    .split(/[\r\n\t,;\s]+/)
    .map((t) => t.trim())
    .filter(Boolean)

  const dates = new Set<string>()
  for (const token of tokens) {
    let yyyy: number
    let mm: number
    let dd: number

    const sepMatch = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(token)
    const compactMatch = /^(\d{4})(\d{2})(\d{2})$/.exec(token)

    if (sepMatch) {
      yyyy = Number(sepMatch[1])
      mm = Number(sepMatch[2])
      dd = Number(sepMatch[3])
    } else if (compactMatch) {
      yyyy = Number(compactMatch[1])
      mm = Number(compactMatch[2])
      dd = Number(compactMatch[3])
    } else {
      continue
    }

    if (mm < 1 || mm > 12 || dd < 1 || dd > 31) continue
    const d = new Date(Date.UTC(yyyy, mm - 1, dd))
    if (
      d.getUTCFullYear() !== yyyy ||
      d.getUTCMonth() !== mm - 1 ||
      d.getUTCDate() !== dd
    ) {
      continue
    }
    dates.add(
      `${String(yyyy).padStart(4, '0')}-${String(mm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`
    )
  }

  return Array.from(dates).sort()
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: (string | number | null | undefined)[][]
): void {
  const escapeCell = (cell: string | number | null | undefined): string => {
    if (cell === null || cell === undefined) return ''
    const str = String(cell)
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const lines = [
    headers.map(escapeCell).join(','),
    ...rows.map((row) => row.map(escapeCell).join(',')),
  ]
  const blob = new Blob(['\ufeff' + lines.join('\n')], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
