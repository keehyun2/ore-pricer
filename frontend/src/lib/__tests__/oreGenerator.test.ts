import { describe, expect, it } from 'vitest'
import {
  DEFAULT_MARKET_DATA,
  DEFAULT_SCENARIO_SHOCKS,
  DEFAULT_TRADES,
  DEFAULT_VALUATION_SETTINGS,
} from '../../data/defaults'
import { generateOreFiles } from '../oreGenerator'
import type { VndBondTrade } from '../../types/ore'

describe('generateOreFiles', () => {
  it('generates all 7 ORE input files for default FxForward + VND Bond portfolio', () => {
    const files = generateOreFiles(
      DEFAULT_TRADES,
      DEFAULT_MARKET_DATA,
      DEFAULT_VALUATION_SETTINGS,
      DEFAULT_SCENARIO_SHOCKS
    )

    expect(Object.keys(files).sort()).toEqual([
      'conventions.xml',
      'curveconfig.xml',
      'market.txt',
      'ore.xml',
      'portfolio.xml',
      'pricingengine.xml',
      'todaysmarket.xml',
    ])

    expect(files['ore.xml']).toContain(
      '<Parameter name="asofDate">2026-05-28</Parameter>'
    )
    expect(files['ore.xml']).toContain(
      '<Parameter name="baseCurrency">VND</Parameter>'
    )
    expect(files['portfolio.xml']).toContain('<Trade id="FX_Forward_2D">')
    expect(files['portfolio.xml']).toContain('<ValueDate>20260530</ValueDate>')
    expect(files['portfolio.xml']).toContain('<Trade id="VGB_10Y_Fixed">')
    expect(files['portfolio.xml']).toContain('<Rate>0.05</Rate>')
    expect(files['pricingengine.xml']).toContain('<Product type="Bond">')
    expect(files['pricingengine.xml']).toContain('<Product type="FxForward">')
  })

  it('syncs asofDate across ore.xml and every quote line in market.txt', () => {
    const customSettings = {
      ...DEFAULT_VALUATION_SETTINGS,
      asofDate: '2026-12-10',
    }
    const files = generateOreFiles(
      DEFAULT_TRADES,
      DEFAULT_MARKET_DATA,
      customSettings,
      DEFAULT_SCENARIO_SHOCKS
    )

    expect(files['ore.xml']).toContain(
      '<Parameter name="asofDate">2026-12-10</Parameter>'
    )
    const quoteLines = files['market.txt']
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
    expect(quoteLines.length).toBeGreaterThan(30)
    for (const line of quoteLines) {
      expect(line.startsWith('2026-12-10 ')).toBe(true)
    }
  })

  it('applies scenario shocks to FX spot, FX forward points, and USD SOFR', () => {
    const files = generateOreFiles(
      DEFAULT_TRADES,
      DEFAULT_MARKET_DATA,
      DEFAULT_VALUATION_SETTINGS,
      {
        fxSpotPct: 1, // 25300 -> 25553
        fxForwardPointsShift: 100, // ON 8 -> 108
        usdSofrBp: 50, // 5.30% -> 5.80% (0.058)
        vndGovZeroBp: 0,
      }
    )

    expect(files['market.txt']).toContain(
      '2026-05-28 FX/RATE/USD/VND 25553.0000000000'
    )
    expect(files['market.txt']).toContain(
      '2026-05-28 FXFWD/RATE/USD/VND/ON 108.0000000000'
    )
    expect(files['market.txt']).toContain(
      '2026-05-28 MM/RATE/USD/SOFR/0D/1D 0.0580000000'
    )
  })

  it('omits VND-GOV-ZERO by default and includes it when selected on a Bond', () => {
    const defaultFiles = generateOreFiles(
      DEFAULT_TRADES,
      DEFAULT_MARKET_DATA,
      DEFAULT_VALUATION_SETTINGS,
      DEFAULT_SCENARIO_SHOCKS
    )
    expect(defaultFiles['curveconfig.xml']).not.toContain('VND-GOV-ZERO')
    expect(defaultFiles['todaysmarket.xml']).not.toContain('VND-GOV-ZERO')
    expect(defaultFiles['conventions.xml']).not.toContain(
      'VND-ZERO-CONVENTIONS'
    )
    expect(defaultFiles['market.txt']).not.toContain('ZERO/RATE/VND/VND-GOV-ZERO')

    const bondWithGovZero: VndBondTrade = {
      ...(DEFAULT_TRADES[1] as VndBondTrade),
      referenceCurveId: 'VND-GOV-ZERO',
    }
    const zeroFiles = generateOreFiles(
      [bondWithGovZero],
      DEFAULT_MARKET_DATA,
      DEFAULT_VALUATION_SETTINGS,
      { ...DEFAULT_SCENARIO_SHOCKS, vndGovZeroBp: 25 }
    )
    expect(zeroFiles['curveconfig.xml']).toContain('<CurveId>VND-GOV-ZERO</CurveId>')
    expect(zeroFiles['todaysmarket.xml']).toContain(
      '<YieldCurve name="VND-GOV-ZERO">Yield/VND/VND-GOV-ZERO</YieldCurve>'
    )
    expect(zeroFiles['conventions.xml']).toContain('<Id>VND-ZERO-CONVENTIONS</Id>')
    expect(zeroFiles['market.txt']).toContain(
      '2026-05-28 ZERO/RATE/VND/VND-GOV-ZERO/A365/1Y 0.0235000000'
    )
  })

  it('escapes XML special characters in user-supplied trade fields', () => {
    const bond = {
      ...(DEFAULT_TRADES[1] as VndBondTrade),
      id: 'Bond<&>1',
      counterparty: 'CPTY_"A"',
    }
    const files = generateOreFiles(
      [bond],
      DEFAULT_MARKET_DATA,
      DEFAULT_VALUATION_SETTINGS,
      DEFAULT_SCENARIO_SHOCKS
    )
    expect(files['portfolio.xml']).toContain('<Trade id="Bond&lt;&amp;&gt;1">')
    expect(files['portfolio.xml']).toContain(
      '<CounterParty>CPTY_&quot;A&quot;</CounterParty>'
    )
  })
})
