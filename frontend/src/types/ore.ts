export type Currency = 'VND' | 'USD'

export type BondCurveChoice = 'VND-IN-USD' | 'VND-GOV-ZERO'

export interface FxForwardTrade {
  id: string
  tradeType: 'FxForward'
  enabled: boolean
  counterparty: string
  nettingSet: string
  valueDate: string // YYYY-MM-DD
  boughtCurrency: Currency
  boughtAmount: number
  soldCurrency: Currency
  soldAmount: number
}

export interface VndBondTrade {
  id: string
  tradeType: 'Bond'
  enabled: boolean
  counterparty: string
  nettingSet: string
  issuerId: string
  securityId: string
  referenceCurveId: BondCurveChoice
  settlementDays: number
  calendar: 'VND' | 'TARGET' | 'WeekendsOnly' | 'US'
  issueDate: string
  startDate: string
  maturityDate: string
  payer: boolean // false = Long/Buy, true = Short/Sell
  currency: 'VND'
  notional: number
  couponRatePct: number // e.g. 5.0 means 5.0%
  frequency: '1Y' | '6M' | '3M'
  dayCounter: 'ACT/ACT' | 'ACT/365' | 'ACT/360' | '30/360'
  paymentConvention: 'F' | 'MF' | 'P'
  scheduleRule: 'Forward' | 'Backward'
}

export type Trade = FxForwardTrade | VndBondTrade

export interface FxForwardPointQuote {
  tenor: string
  points: number
}

export interface RateQuote {
  tenor: string
  ratePct: number
}

export interface MarketDataState {
  fxSpotUsdVnd: number
  fxForwardPoints: FxForwardPointQuote[]
  usdSofrDeposit1D: number
  usdSofrOis: RateQuote[]
  vndGovZero: RateQuote[]
  vndHolidays: string[] // YYYY-MM-DD
}

export interface ScenarioShocks {
  fxSpotPct: number
  fxForwardPointsShift: number
  usdSofrBp: number
  vndGovZeroBp: number
}

export interface ValuationSettings {
  asofDate: string
  baseCurrency: Currency
  curveGrid: string
}

export interface V2NPVRow {
  tradeId: string
  tradeType: string
  maturity: string
  maturityTime: number
  npv: number
  npvCurrency: string
  npvBase: number
  baseCurrency: string
  notional: number
  notionalCurrency: string
  notionalBase: number
  nettingSet: string
  counterParty: string
}

export interface V2CashflowRow {
  tradeId: string
  type: string
  cashflowNo: number
  legNo: number
  payDate: string
  flowType: string
  amount: number
  currency: string
  coupon?: number
  accrual?: number
  accrualStartDate: string
  accrualEndDate: string
  accruedAmount?: number
  notional?: number
  discountFactor?: number
  presentValue?: number
  fxRate?: number
  presentValueBase?: number
  baseCurrency: string
}

export interface V2CurvePoint {
  tenor: string
  date: string
  values: Record<string, number>
}

export interface V2CurvesData {
  curveNames: string[]
  points: V2CurvePoint[]
}

export interface V2Results {
  npv: V2NPVRow[]
  flows: V2CashflowRow[]
  curves: V2CurvesData
}

export interface V2ValuateResponse {
  success: boolean
  durationMs: number
  results?: V2Results
  rawOutputs?: Record<string, string>
  logs: string
  error?: string
}

export interface V2HealthResponse {
  status: string
  version: string
  mode: string
  orePath: string
}
