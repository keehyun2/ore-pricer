import {
  addTenorToDate,
  adjustWeekendDate,
  getTodayBusinessDate,
} from '../lib/finance'
import { VND_HOLIDAYS } from './vndHolidays'
import type {
  MarketDataState,
  ScenarioShocks,
  Trade,
  ValuationSettings,
} from '../types/ore'

export function createDefaultValuationSettings(
  now: Date = new Date()
): ValuationSettings {
  return {
    asofDate: getTodayBusinessDate(now),
    baseCurrency: 'VND',
    curveGrid: '240,1M',
  }
}

export const DEFAULT_VALUATION_SETTINGS: ValuationSettings =
  createDefaultValuationSettings()

export const DEFAULT_SCENARIO_SHOCKS: ScenarioShocks = {
  fxSpotPct: 0,
  fxForwardPointsShift: 0,
  usdSofrBp: 0,
  vndGovZeroBp: 0,
}

export function createDefaultTrades(
  asofDate: string = getTodayBusinessDate()
): Trade[] {
  return [
    {
      id: 'FX_Forward_3M',
      tradeType: 'FxForward',
      enabled: true,
      counterparty: 'CPTY_A',
      nettingSet: 'CPTY_A',
      valueDate: adjustWeekendDate(addTenorToDate(asofDate, '3M'), 'following'),
      boughtCurrency: 'VND',
      boughtAmount: 25_000_000_000,
      soldCurrency: 'USD',
      soldAmount: 1_000_000,
    },
    {
      id: 'VGB_10Y_Fixed',
      tradeType: 'Bond',
      enabled: true,
      counterparty: 'CPTY_A',
      nettingSet: '',
      issuerId: 'VND_GOV',
      securityId: 'SECURITY_1',
      referenceCurveId: 'VND-IN-USD',
      settlementDays: 2,
      calendar: 'VND',
      issueDate: '2025-02-03',
      startDate: '2025-02-03',
      maturityDate: '2035-02-03',
      payer: false,
      currency: 'VND',
      notional: 10_000_000,
      couponRatePct: 5.0,
      frequency: '1Y',
      dayCounter: 'ACT/ACT',
      paymentConvention: 'F',
      scheduleRule: 'Forward',
    },
  ]
}

export const DEFAULT_TRADES: Trade[] = createDefaultTrades(
  DEFAULT_VALUATION_SETTINGS.asofDate
)

export const DEFAULT_MARKET_DATA: MarketDataState = {
  fxSpotUsdVnd: 25300,
  fxForwardPoints: [
    { tenor: 'ON', points: 8.0 },
    { tenor: 'SN', points: 8.5 },
    { tenor: 'TN', points: 8.6 },
    { tenor: '1W', points: 60.0 },
    { tenor: '2W', points: 120.0 },
    { tenor: '3W', points: 180.0 },
    { tenor: '1M', points: 240.0 },
    { tenor: '2M', points: 480.0 },
    { tenor: '3M', points: 720.0 },
    { tenor: '4M', points: 960.0 },
    { tenor: '5M', points: 1200.0 },
    { tenor: '6M', points: 1440.0 },
    { tenor: '7M', points: 1680.0 },
    { tenor: '8M', points: 1920.0 },
    { tenor: '9M', points: 2160.0 },
    { tenor: '10M', points: 2400.0 },
    { tenor: '11M', points: 2640.0 },
    { tenor: '1Y', points: 2880.0 },
    { tenor: '15M', points: 3600.0 },
    { tenor: '18M', points: 4320.0 },
    { tenor: '21M', points: 5040.0 },
  ],
  usdSofrDeposit1D: 5.3,
  usdSofrOis: [
    { tenor: '1W', ratePct: 5.353 },
    { tenor: '2W', ratePct: 5.362 },
    { tenor: '3W', ratePct: 5.3664 },
    { tenor: '1M', ratePct: 5.38 },
    { tenor: '2M', ratePct: 5.4186 },
    { tenor: '3M', ratePct: 5.45 },
    { tenor: '4M', ratePct: 5.47 },
    { tenor: '5M', ratePct: 5.49 },
    { tenor: '6M', ratePct: 5.5 },
    { tenor: '7M', ratePct: 5.51 },
    { tenor: '8M', ratePct: 5.52 },
    { tenor: '9M', ratePct: 5.525 },
    { tenor: '10M', ratePct: 5.53 },
    { tenor: '11M', ratePct: 5.535 },
    { tenor: '1Y', ratePct: 5.54 },
    { tenor: '2Y', ratePct: 5.2 },
    { tenor: '3Y', ratePct: 4.85 },
    { tenor: '4Y', ratePct: 4.65 },
    { tenor: '5Y', ratePct: 4.55 },
    { tenor: '6Y', ratePct: 4.48 },
    { tenor: '7Y', ratePct: 4.42 },
    { tenor: '8Y', ratePct: 4.38 },
    { tenor: '9Y', ratePct: 4.35 },
    { tenor: '10Y', ratePct: 4.32 },
    { tenor: '11Y', ratePct: 4.29 },
    { tenor: '12Y', ratePct: 4.27 },
    { tenor: '15Y', ratePct: 4.23 },
    { tenor: '20Y', ratePct: 4.18 },
    { tenor: '25Y', ratePct: 4.12 },
    { tenor: '30Y', ratePct: 4.05 },
    { tenor: '40Y', ratePct: 3.95 },
  ],
  vndGovZero: [
    { tenor: '1Y', ratePct: 2.1 },
    { tenor: '2Y', ratePct: 2.3 },
    { tenor: '3Y', ratePct: 2.5 },
    { tenor: '5Y', ratePct: 2.75 },
    { tenor: '7Y', ratePct: 2.95 },
    { tenor: '10Y', ratePct: 3.15 },
    { tenor: '15Y', ratePct: 3.35 },
    { tenor: '20Y', ratePct: 3.45 },
    { tenor: '30Y', ratePct: 3.55 },
  ],
  vndHolidays: [...VND_HOLIDAYS],
}

export const PRODUCTION_API_URL = 'https://api.no-1.top/ore/api'
export const DEFAULT_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? PRODUCTION_API_URL : '/api')
