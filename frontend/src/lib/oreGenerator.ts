import type {
  FxForwardTrade,
  MarketDataState,
  ScenarioShocks,
  Trade,
  ValuationSettings,
  VndBondTrade,
} from '../types/ore'

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function formatOreDateCompact(isoDate: string): string {
  return isoDate.replace(/-/g, '')
}

function formatFloat(val: number, decimals = 6): string {
  if (!Number.isFinite(val)) return '0'
  return val.toFixed(decimals)
}

function formatMarketFloat(val: number): string {
  if (!Number.isFinite(val)) return '0.0000000000'
  return val.toFixed(10)
}

function generateOreXml(settings: ValuationSettings): string {
  return `<?xml version="1.0"?>
<ORE>
  <Setup>
    <Parameter name="asofDate">${escapeXml(settings.asofDate)}</Parameter>
    <Parameter name="inputPath">Input</Parameter>
    <Parameter name="outputPath">Output</Parameter>
    <Parameter name="logFile">log.txt</Parameter>
    <Parameter name="logMask">31</Parameter>
    <Parameter name="marketDataFile">market.txt</Parameter>
    <Parameter name="implyTodaysFixings">N</Parameter>
    <Parameter name="curveConfigFile">curveconfig.xml</Parameter>
    <Parameter name="conventionsFile">conventions.xml</Parameter>
    <Parameter name="marketConfigFile">todaysmarket.xml</Parameter>
    <Parameter name="pricingEnginesFile">pricingengine.xml</Parameter>
    <Parameter name="portfolioFile">portfolio.xml</Parameter>
    <Parameter name="calendarAdjustment">cal.xml</Parameter>
    <Parameter name="observationModel">None</Parameter>
  </Setup>
  <Markets>
    <Parameter name="lgmcalibration">default</Parameter>
    <Parameter name="fxcalibration">default</Parameter>
    <Parameter name="infcalibration">default</Parameter>
    <Parameter name="pricing">default</Parameter>
    <Parameter name="simulation">default</Parameter>
    <Parameter name="sensitivity">default</Parameter>
  </Markets>
  <Analytics>
    <Analytic type="npv">
      <Parameter name="active">Y</Parameter>
      <Parameter name="baseCurrency">${escapeXml(settings.baseCurrency)}</Parameter>
      <Parameter name="outputFileName">npv.csv</Parameter>
    </Analytic>
    <Analytic type="cashflow">
      <Parameter name="active">Y</Parameter>
      <Parameter name="outputFileName">flows.csv</Parameter>
    </Analytic>
    <Analytic type="curves">
      <Parameter name="active">Y</Parameter>
      <Parameter name="configuration">default</Parameter>
      <Parameter name="grid">${escapeXml(settings.curveGrid)}</Parameter>
      <Parameter name="outputFileName">curves.csv</Parameter>
    </Analytic>
  </Analytics>
</ORE>
`
}

function renderFxForwardTrade(trade: FxForwardTrade): string {
  const nettingTag = trade.nettingSet.trim()
    ? `<NettingSetId>${escapeXml(trade.nettingSet.trim())}</NettingSetId>`
    : '<NettingSetId/>'

  return `  <Trade id="${escapeXml(trade.id.trim())}">
    <TradeType>FxForward</TradeType>
    <Envelope>
      <CounterParty>${escapeXml(trade.counterparty.trim() || 'CPTY_A')}</CounterParty>
      ${nettingTag}
      <AdditionalFields/>
    </Envelope>
    <FxForwardData>
      <ValueDate>${escapeXml(formatOreDateCompact(trade.valueDate))}</ValueDate>
      <BoughtCurrency>${escapeXml(trade.boughtCurrency)}</BoughtCurrency>
      <BoughtAmount>${formatFloat(trade.boughtAmount, 2)}</BoughtAmount>
      <SoldCurrency>${escapeXml(trade.soldCurrency)}</SoldCurrency>
      <SoldAmount>${formatFloat(trade.soldAmount, 2)}</SoldAmount>
    </FxForwardData>
  </Trade>`
}

function renderBondTrade(trade: VndBondTrade): string {
  const nettingTag = trade.nettingSet.trim()
    ? `<NettingSetId>${escapeXml(trade.nettingSet.trim())}</NettingSetId>`
    : '<NettingSetId/>'

  const couponDecimal = (trade.couponRatePct / 100).toFixed(8).replace(/0+$/, '').replace(/\.$/, '')

  return `  <Trade id="${escapeXml(trade.id.trim())}">
    <TradeType>Bond</TradeType>
    <Envelope>
      <CounterParty>${escapeXml(trade.counterparty.trim() || 'CPTY_A')}</CounterParty>
      ${nettingTag}
      <AdditionalFields/>
    </Envelope>
    <BondData>
      <IssuerId>${escapeXml(trade.issuerId.trim() || 'VND_GOV')}</IssuerId>
      <CreditCurveId></CreditCurveId>
      <SecurityId>${escapeXml(trade.securityId.trim() || 'SECURITY_1')}</SecurityId>
      <ReferenceCurveId>${escapeXml(trade.referenceCurveId)}</ReferenceCurveId>
      <SettlementDays>${Math.max(0, Math.round(trade.settlementDays))}</SettlementDays>
      <Calendar>${escapeXml(trade.calendar)}</Calendar>
      <IssueDate>${escapeXml(trade.issueDate)}</IssueDate>
      <LegData>
        <LegType>Fixed</LegType>
        <Payer>${trade.payer ? 'true' : 'false'}</Payer>
        <Currency>${escapeXml(trade.currency)}</Currency>
        <Notionals>
          <Notional>${formatFloat(trade.notional, 6)}</Notional>
        </Notionals>
        <DayCounter>${escapeXml(trade.dayCounter)}</DayCounter>
        <PaymentConvention>${escapeXml(trade.paymentConvention)}</PaymentConvention>
        <FixedLegData>
          <Rates>
            <Rate>${couponDecimal}</Rate>
          </Rates>
        </FixedLegData>
        <ScheduleData>
          <Rules>
            <StartDate>${escapeXml(trade.startDate)}</StartDate>
            <EndDate>${escapeXml(trade.maturityDate)}</EndDate>
            <Tenor>${escapeXml(trade.frequency)}</Tenor>
            <Calendar>${escapeXml(trade.calendar)}</Calendar>
            <Convention>${escapeXml(trade.paymentConvention)}</Convention>
            <TermConvention>${escapeXml(trade.paymentConvention)}</TermConvention>
            <Rule>${escapeXml(trade.scheduleRule)}</Rule>
            <EndOfMonth/>
            <FirstDate/>
            <LastDate/>
          </Rules>
        </ScheduleData>
      </LegData>
    </BondData>
  </Trade>`
}

function generatePortfolioXml(activeTrades: Trade[]): string {
  const tradeBlocks = activeTrades.map((t) =>
    t.tradeType === 'FxForward' ? renderFxForwardTrade(t) : renderBondTrade(t)
  )

  return `<?xml version="1.0" encoding="utf-8"?>
<Portfolio>
${tradeBlocks.join('\n')}
</Portfolio>
`
}

function generateMarketTxt(
  market: MarketDataState,
  settings: ValuationSettings,
  shocks: ScenarioShocks,
  includeVndGovZero: boolean
): string {
  const date = settings.asofDate
  const lines: string[] = []

  const shockedSpot = Math.max(0.0001, market.fxSpotUsdVnd * (1 + shocks.fxSpotPct / 100))
  lines.push(`${date} FX/RATE/USD/VND ${formatMarketFloat(shockedSpot)}`)

  for (const q of market.fxForwardPoints) {
    const tenor = q.tenor.trim().toUpperCase()
    if (!tenor) continue
    const pts = q.points + shocks.fxForwardPointsShift
    lines.push(`${date} FXFWD/RATE/USD/VND/${tenor} ${formatMarketFloat(pts)}`)
  }

  lines.push('')
  const depositDecimal = (market.usdSofrDeposit1D + shocks.usdSofrBp / 100) / 100
  lines.push(`${date} MM/RATE/USD/SOFR/0D/1D ${formatMarketFloat(depositDecimal)}`)

  for (const q of market.usdSofrOis) {
    const tenor = q.tenor.trim().toUpperCase()
    if (!tenor) continue
    const rateDecimal = (q.ratePct + shocks.usdSofrBp / 100) / 100
    lines.push(`${date} IR_SWAP/RATE/USD/SOFR/0D/1D/${tenor} ${formatMarketFloat(rateDecimal)}`)
  }

  if (includeVndGovZero) {
    lines.push('')
    for (const q of market.vndGovZero) {
      const tenor = q.tenor.trim().toUpperCase()
      if (!tenor) continue
      const rateDecimal = (q.ratePct + shocks.vndGovZeroBp / 100) / 100
      lines.push(`${date} ZERO/RATE/VND/VND-GOV-ZERO/A365/${tenor} ${formatMarketFloat(rateDecimal)}`)
    }
  }

  return lines.join('\n') + '\n'
}

function generateCurveConfigXml(
  market: MarketDataState,
  includeVndGovZero: boolean
): string {
  const fxQuotes = market.fxForwardPoints
    .filter((q) => q.tenor.trim() !== '')
    .map(
      (q) =>
        `            <Quote optional="true">FXFWD/RATE/USD/VND/${escapeXml(q.tenor.trim().toUpperCase())}</Quote>`
    )
    .join('\n')

  const sofrQuotes = market.usdSofrOis
    .filter((q) => q.tenor.trim() !== '')
    .map(
      (q) =>
        `            <Quote optional="true">IR_SWAP/RATE/USD/SOFR/0D/1D/${escapeXml(q.tenor.trim().toUpperCase())}</Quote>`
    )
    .join('\n')

  const vndZeroBlock = includeVndGovZero
    ? `
    <YieldCurve>
      <CurveId>VND-GOV-ZERO</CurveId>
      <CurveDescription>VND government zero yield curve</CurveDescription>
      <Currency>VND</Currency>
      <DiscountCurve/>
      <Segments>
        <Direct>
          <Type>Zero</Type>
          <Quotes>
${market.vndGovZero
  .filter((q) => q.tenor.trim() !== '')
  .map(
    (q) =>
      `            <Quote>ZERO/RATE/VND/VND-GOV-ZERO/A365/${escapeXml(q.tenor.trim().toUpperCase())}</Quote>`
  )
  .join('\n')}
          </Quotes>
          <Conventions>VND-ZERO-CONVENTIONS</Conventions>
        </Direct>
      </Segments>
      <InterpolationVariable>Zero</InterpolationVariable>
      <InterpolationMethod>Linear</InterpolationMethod>
      <YieldCurveDayCounter>A365</YieldCurveDayCounter>
      <Extrapolation>true</Extrapolation>
    </YieldCurve>`
    : ''

  return `<?xml version="1.0"?>
<CurveConfiguration>
  <YieldCurves>
    <YieldCurve>
      <CurveId>VND-IN-USD</CurveId>
      <CurveDescription>VND collateralised in USD discount curve</CurveDescription>
      <Currency>VND</Currency>
      <DiscountCurve/>
      <Segments>
        <CrossCurrency>
          <Type>FX Forward</Type>
          <Quotes>
${fxQuotes}
          </Quotes>
          <Conventions>USD-VND-FX</Conventions>
          <DiscountCurve/>
          <SpotRate>FX/RATE/USD/VND</SpotRate>
        </CrossCurrency>
      </Segments>
      <InterpolationVariable>Discount</InterpolationVariable>
      <InterpolationMethod>LogLinear</InterpolationMethod>
      <YieldCurveDayCounter>A365</YieldCurveDayCounter>
      <Tolerance>0.0000000000010000</Tolerance>
      <Extrapolation>true</Extrapolation>
      <BootstrapConfig>
        <Accuracy>0.0000000000010000</Accuracy>
        <GlobalAccuracy>0.0000000000010000</GlobalAccuracy>
        <DontThrow>false</DontThrow>
        <MaxAttempts>5</MaxAttempts>
        <MaxFactor>2</MaxFactor>
        <MinFactor>2</MinFactor>
        <DontThrowSteps>10</DontThrowSteps>
      </BootstrapConfig>
    </YieldCurve>
    <YieldCurve>
      <CurveId>USD-SOFR</CurveId>
      <CurveDescription>USD SOFR discount curve</CurveDescription>
      <Currency>USD</Currency>
      <DiscountCurve>USD-SOFR</DiscountCurve>
      <Segments>
        <Simple>
          <Type>Deposit</Type>
          <Quotes>
            <Quote>MM/RATE/USD/SOFR/0D/1D</Quote>
          </Quotes>
          <Conventions>USD-ON-SOFR-DEPOSIT</Conventions>
          <ProjectionCurve>USD-SOFR</ProjectionCurve>
        </Simple>
        <Simple>
          <Type>OIS</Type>
          <Quotes>
${sofrQuotes}
          </Quotes>
          <Conventions>USD-SOFR-OIS</Conventions>
        </Simple>
      </Segments>
      <InterpolationVariable>Discount</InterpolationVariable>
      <InterpolationMethod>LogLinear</InterpolationMethod>
      <YieldCurveDayCounter>A365</YieldCurveDayCounter>
      <Tolerance>0.0000000000010000</Tolerance>
      <Extrapolation>true</Extrapolation>
      <BootstrapConfig>
        <Accuracy>0.0000000000010000</Accuracy>
        <GlobalAccuracy>0.0000000000010000</GlobalAccuracy>
        <DontThrow>false</DontThrow>
        <MaxAttempts>5</MaxAttempts>
        <MaxFactor>2</MaxFactor>
        <MinFactor>2</MinFactor>
        <DontThrowSteps>10</DontThrowSteps>
      </BootstrapConfig>
    </YieldCurve>${vndZeroBlock}
  </YieldCurves>
</CurveConfiguration>
`
}

function generateTodaysMarketXml(includeVndGovZero: boolean): string {
  const vndZeroCurveEntry = includeVndGovZero
    ? `\n    <YieldCurve name="VND-GOV-ZERO">Yield/VND/VND-GOV-ZERO</YieldCurve>`
    : ''

  return `<?xml version="1.0"?>
<TodaysMarket>
  <Configuration id="default"/>
  <YieldCurves id="default">
    <YieldCurve name="VND-IN-USD">Yield/VND/VND-IN-USD</YieldCurve>${vndZeroCurveEntry}
  </YieldCurves>
  <DiscountingCurves id="default">
    <DiscountingCurve currency="VND">Yield/VND/VND-IN-USD</DiscountingCurve>
    <DiscountingCurve currency="USD">Yield/USD/USD-SOFR</DiscountingCurve>
  </DiscountingCurves>
  <FxSpots id="default">
    <FxSpot pair="USDVND">FX/USD/VND</FxSpot>
  </FxSpots>
</TodaysMarket>
`
}

function generateConventionsXml(includeVndGovZero: boolean): string {
  const vndZeroConvention = includeVndGovZero
    ? `
  <Zero>
    <Id>VND-ZERO-CONVENTIONS</Id>
    <TenorBased>true</TenorBased>
    <DayCounter>A365</DayCounter>
    <Compounding>Continuous</Compounding>
    <CompoundingFrequency>Daily</CompoundingFrequency>
    <TenorCalendar>VND</TenorCalendar>
    <SpotLag>2</SpotLag>
    <SpotCalendar>VND</SpotCalendar>
    <RollConvention>Following</RollConvention>
    <EOM>false</EOM>
  </Zero>`
    : ''

  return `<?xml version="1.0"?>
<Conventions>
  <Deposit>
    <Id>USD-ON-SOFR-DEPOSIT</Id>
    <IndexBased>true</IndexBased>
    <Index>USD-SOFR</Index>
  </Deposit>
  <OIS>
    <Id>USD-SOFR-OIS</Id>
    <SpotLag>0</SpotLag>
    <Index>USD-SOFR</Index>
    <FixedDayCounter>A360</FixedDayCounter>
    <PaymentLag>2</PaymentLag>
    <EOM>false</EOM>
    <FixedFrequency>Annual</FixedFrequency>
    <FixedConvention>MF</FixedConvention>
    <FixedPaymentConvention>MF</FixedPaymentConvention>
    <Rule>Backward</Rule>
  </OIS>
  <FX>
    <Id>USD-VND-FX</Id>
    <SpotDays>2</SpotDays>
    <SourceCurrency>USD</SourceCurrency>
    <TargetCurrency>VND</TargetCurrency>
    <PointsFactor>1</PointsFactor>
    <AdvanceCalendar>US,VND</AdvanceCalendar>
    <SpotRelative>true</SpotRelative>
  </FX>
  <OvernightIndex>
    <Id>USD-SOFR</Id>
    <FixingCalendar>US</FixingCalendar>
    <DayCounter>A360</DayCounter>
    <SettlementDays>0</SettlementDays>
  </OvernightIndex>${vndZeroConvention}
</Conventions>
`
}

function generateCalXml(holidays: readonly string[]): string {
  const validDates = Array.from(
    new Set(
      holidays
        .map((d) => d.trim())
        .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    )
  ).sort()

  const additionalHolidaysXml =
    validDates.length > 0
      ? `    <AdditionalHolidays>\n${validDates
          .map((d) => `      <Date>${d}</Date>`)
          .join('\n')}\n    </AdditionalHolidays>`
      : '    <AdditionalHolidays/>'

  return `<?xml version="1.0" encoding="utf-8"?>
<CalendarAdjustments>
  <Calendar name="VND">
${additionalHolidaysXml}
    <AdditionalBusinessDays/>
  </Calendar>
</CalendarAdjustments>
`
}

function generatePricingEngineXml(): string {
  return `<?xml version="1.0"?>
<PricingEngines>
  <Product type="Bond">
    <Model>DiscountedCashflows</Model>
    <ModelParameters>
      <Parameter name="OpenEndDateReplacement">50Y</Parameter>
    </ModelParameters>
    <Engine>DiscountingRiskyBondEngine</Engine>
    <EngineParameters>
      <Parameter name="TimestepPeriod">6M</Parameter>
      <Parameter name="SensitivityTemplate">IR_Analytical</Parameter>
    </EngineParameters>
  </Product>
  <Product type="FxForward">
    <Model>DiscountedCashflows</Model>
    <ModelParameters/>
    <Engine>DiscountingFxForwardEngine</Engine>
    <EngineParameters/>
  </Product>
</PricingEngines>
`
}

export function generateOreFiles(
  trades: Trade[],
  market: MarketDataState,
  settings: ValuationSettings,
  shocks: ScenarioShocks
): Record<string, string> {
  const activeTrades = trades.filter((t) => t.enabled)
  if (activeTrades.length === 0) {
    throw new Error('평가할 활성 거래가 없습니다. 포트폴리오에서 최소 1개 이상의 거래를 활성화하세요.')
  }

  const seenIds = new Set<string>()
  for (const t of activeTrades) {
    const trimmed = t.id.trim()
    if (!trimmed) {
      throw new Error('거래 ID가 비어 있는 항목이 있습니다.')
    }
    if (seenIds.has(trimmed)) {
      throw new Error(`중복된 거래 ID가 있습니다: ${trimmed}`)
    }
    seenIds.add(trimmed)
    if (t.tradeType === 'FxForward' && t.boughtCurrency === t.soldCurrency) {
      throw new Error(`FX Forward(${trimmed})의 매수 통화와 매도 통화가 같을 수 없습니다.`)
    }
  }

  const needsVndGovZero = activeTrades.some(
    (t) => t.tradeType === 'Bond' && t.referenceCurveId === 'VND-GOV-ZERO'
  )

  return {
    'ore.xml': generateOreXml(settings),
    'portfolio.xml': generatePortfolioXml(activeTrades),
    'market.txt': generateMarketTxt(market, settings, shocks, needsVndGovZero),
    'curveconfig.xml': generateCurveConfigXml(market, needsVndGovZero),
    'todaysmarket.xml': generateTodaysMarketXml(needsVndGovZero),
    'conventions.xml': generateConventionsXml(needsVndGovZero),
    'pricingengine.xml': generatePricingEngineXml(),
    'cal.xml': generateCalXml(market.vndHolidays),
  }
}
