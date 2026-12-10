import { describe, expect, it } from 'vitest'
import {
  addTenorToDate,
  adjustWeekendDate,
  computeBondAnalytics,
  computeZeroRatePct,
  getTodayBusinessDate,
  parseHolidayDates,
  parseTabularQuotes,
} from '../finance'
import type { V2CashflowRow, V2NPVRow } from '../../types/ore'

describe('finance helpers', () => {
  it('computes continuous zero rate safely from discount factor', () => {
    const df1Y = Math.exp(-0.05)
    const zero = computeZeroRatePct(df1Y, '2026-05-28', '2027-05-28')
    expect(zero).not.toBeNull()
    expect(zero!).toBeCloseTo(5.0, 4)

    expect(computeZeroRatePct(0, '2026-05-28', '2027-05-28')).toBeNull()
    expect(computeZeroRatePct(0.95, '2026-05-28', '2026-05-28')).toBeNull()
  })

  it('computes Bond dirty, accrued, and clean price matching Bond-VND fixture', () => {
    const npvRow: V2NPVRow = {
      tradeId: 'Bond_Fixed',
      tradeType: 'Bond',
      maturity: '2035-02-05',
      maturityTime: 8.693151,
      npv: 5203671.56032,
      npvCurrency: 'VND',
      npvBase: 5203671.56032,
      baseCurrency: 'VND',
      notional: 10000000,
      notionalCurrency: 'VND',
      notionalBase: 10000000,
      nettingSet: '',
      counterParty: 'CPTY_A',
    }
    const flows: V2CashflowRow[] = [
      {
        tradeId: 'Bond_Fixed',
        type: 'Bond',
        cashflowNo: 1,
        legNo: 0,
        payDate: '2027-02-03',
        flowType: 'Interest',
        amount: 500000,
        currency: 'VND',
        accrualStartDate: '2026-02-03',
        accrualEndDate: '2027-02-03',
        accruedAmount: 156164.3836,
        baseCurrency: 'VND',
      },
    ]

    const analytics = computeBondAnalytics(npvRow, flows)
    expect(analytics.dirtyPrice).toBeCloseTo(5203671.56032, 4)
    expect(analytics.accruedInterest).toBeCloseTo(156164.3836, 4)
    expect(analytics.cleanPrice).toBeCloseTo(5047507.17672, 2)
    expect(analytics.cleanPricePct).toBeCloseTo(50.47507, 3)
  })

  it('parses Excel TSV clipboard quotes and ignores header rows', () => {
    const tsv = 'Tenor\tRate\n1Y\t5.54%\n2Y\t5.20\n5Y,4.55\n'
    expect(parseTabularQuotes(tsv)).toEqual([
      { tenor: '1Y', value: 5.54 },
      { tenor: '2Y', value: 5.2 },
      { tenor: '5Y', value: 4.55 },
    ])
  })

  it('adds tenors to ISO dates accurately', () => {
    expect(addTenorToDate('2026-05-28', '1W')).toBe('2026-06-04')
    expect(addTenorToDate('2026-05-28', '3M')).toBe('2026-08-28')
    expect(addTenorToDate('2026-05-28', '10Y')).toBe('2036-05-28')
  })

  it('adjusts weekend dates to preceding Friday or following Monday', () => {
    // 2026-12-12 is Saturday, 2026-12-13 is Sunday
    expect(adjustWeekendDate('2026-12-11', 'preceding')).toBe('2026-12-11')
    expect(adjustWeekendDate('2026-12-12', 'preceding')).toBe('2026-12-11')
    expect(adjustWeekendDate('2026-12-13', 'preceding')).toBe('2026-12-11')
    expect(adjustWeekendDate('2026-12-12', 'following')).toBe('2026-12-14')
    expect(adjustWeekendDate('2026-12-13', 'following')).toBe('2026-12-14')
  })

  it('returns local business date rolling weekends back to Friday', () => {
    expect(getTodayBusinessDate(new Date(2026, 11, 10, 12, 0, 0))).toBe('2026-12-10') // Thu
    expect(getTodayBusinessDate(new Date(2026, 11, 12, 9, 0, 0))).toBe('2026-12-11') // Sat -> Fri
    expect(getTodayBusinessDate(new Date(2026, 11, 13, 23, 30, 0))).toBe('2026-12-11') // Sun -> Fri
  })

  it('parses holiday dates in multiple formats, deduplicates, and sorts them', () => {
    const raw =
      'Date\n2026/05/01\n2026-01-01, 20260430\n2026-01-01\n2026-02-30\ninvalid'
    expect(parseHolidayDates(raw)).toEqual([
      '2026-01-01',
      '2026-04-30',
      '2026-05-01',
    ])
  })
})
