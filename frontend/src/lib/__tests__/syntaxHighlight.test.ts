import { describe, expect, it } from 'vitest'
import { detectLanguage, highlightLines } from '../syntaxHighlight'

function reconstruct(content: string, filename: string): string {
  const lang = detectLanguage(filename)
  return highlightLines(content, lang)
    .map((tokens) => tokens.map((t) => t.text).join(''))
    .join('\n')
}

describe('syntaxHighlight', () => {
  it('detects languages from filenames', () => {
    expect(detectLanguage('portfolio.xml')).toBe('xml')
    expect(detectLanguage('ore-execution.log')).toBe('log')
    expect(detectLanguage('npv.csv')).toBe('csv')
    expect(detectLanguage('market.txt')).toBe('market')
    expect(detectLanguage('readme')).toBe('plain')
  })

  it('losslessly tokenizes XML with declarations, comments, attributes, and values', () => {
    const xml = [
      '<?xml version="1.0"?>',
      '<!-- Multi-line',
      '     ORE comment -->',
      '<Portfolio>',
      '  <Trade id="FX_FWD_1">',
      '    <TradeType>FxForward</TradeType>',
      '    <BoughtAmount>25450000000</BoughtAmount>',
      '    <ValueDate>2025-07-15</ValueDate>',
      '    <EmptyTag/>',
      '  </Trade>',
      '</Portfolio>',
    ].join('\n')

    expect(reconstruct(xml, 'portfolio.xml')).toBe(xml)

    const lines = highlightLines(xml, 'xml')
    expect(lines[0][0].kind).toBe('pi')
    expect(lines[1][0].kind).toBe('comment')
    expect(lines[2][0].kind).toBe('comment')

    const tradeLine = lines[4]
    expect(tradeLine.some((t) => t.kind === 'tag' && t.text === 'Trade')).toBe(true)
    expect(tradeLine.some((t) => t.kind === 'attr' && t.text === 'id')).toBe(true)
    expect(tradeLine.some((t) => t.kind === 'string' && t.text === '"FX_FWD_1"')).toBe(
      true
    )

    const amountLine = lines[6]
    expect(
      amountLine.some((t) => t.kind === 'number' && t.text === '25450000000')
    ).toBe(true)
  })

  it('highlights errors and warnings in ORE logs losslessly', () => {
    const log = [
      '2025-04-15 10:00:00 Starting ORE',
      'WARNING: Missing optional fixing',
      'ERROR: Failed to bootstrap curve',
    ].join('\n')

    expect(reconstruct(log, 'ore-execution.log')).toBe(log)
    const lines = highlightLines(log, 'log')
    expect(lines[0][0].kind).toBe('comment')
    expect(lines[1][0].kind).toBe('warn')
    expect(lines[2][0].kind).toBe('error')
  })

  it('highlights CSV headers and numeric values losslessly', () => {
    const csv = ['TradeId,Maturity,NPV', 'FX_FWD_1,2025-07-15,12345.67'].join('\n')
    expect(reconstruct(csv, 'npv.csv')).toBe(csv)

    const lines = highlightLines(csv, 'csv')
    expect(lines[0][0].kind).toBe('header')
    expect(lines[1].some((t) => t.kind === 'attr' && t.text === '2025-07-15')).toBe(true)
    expect(lines[1].some((t) => t.kind === 'number' && t.text === '12345.67')).toBe(true)
  })

  it('highlights ORE market.txt quotes losslessly', () => {
    const market = [
      '# USD/VND Spot',
      '20250415 FX/RATE/USD/VND 25450',
    ].join('\n')
    expect(reconstruct(market, 'market.txt')).toBe(market)

    const lines = highlightLines(market, 'market')
    expect(lines[0][0].kind).toBe('comment')
    expect(lines[1].some((t) => t.kind === 'attr' && t.text === '20250415')).toBe(true)
    expect(
      lines[1].some((t) => t.kind === 'string' && t.text === 'FX/RATE/USD/VND')
    ).toBe(true)
    expect(lines[1].some((t) => t.kind === 'number' && t.text === '25450')).toBe(true)
  })
})
