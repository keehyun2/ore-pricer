import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  Code2,
  LineChart as LineChartIcon,
} from 'lucide-react'
import { HeaderBar, type ServerStatus } from './components/HeaderBar'
import { MarketDataTab } from './components/MarketData/MarketDataTab'
import { PortfolioTab } from './components/Portfolio/PortfolioTab'
import { ResultsTab } from './components/Results/ResultsTab'
import { SettingsModal } from './components/SettingsModal'
import { XmlDebugTab } from './components/XmlDebug/XmlDebugTab'
import {
  createDefaultTrades,
  createDefaultValuationSettings,
  DEFAULT_API_BASE_URL,
  DEFAULT_MARKET_DATA,
  DEFAULT_SCENARIO_SHOCKS,
} from './data/defaults'
import { generateOreFiles } from './lib/oreGenerator'
import { useDisplayPreferences } from './lib/useDisplayPreferences'
import { checkOreHealth, valuateWithOre } from './services/oreApi'
import type {
  MarketDataState,
  ScenarioShocks,
  Trade,
  ValuationSettings,
  V2HealthResponse,
  V2ValuateResponse,
} from './types/ore'

const STORAGE_KEY = 'ore-pricer:v1'

type MainTab = 'portfolio' | 'market' | 'results' | 'debug'

interface PersistedWorkspace {
  apiBaseUrl: string
  settings: ValuationSettings
  trades: Trade[]
  market: MarketDataState
  shocks: ScenarioShocks
}

function loadPersistedWorkspace(): PersistedWorkspace {
  const defaultSettings = createDefaultValuationSettings()
  const defaultTrades = createDefaultTrades(defaultSettings.asofDate)

  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedWorkspace>
      return {
        apiBaseUrl: parsed.apiBaseUrl || DEFAULT_API_BASE_URL,
        settings: { ...defaultSettings, ...parsed.settings },
        trades:
          Array.isArray(parsed.trades) && parsed.trades.length > 0
            ? parsed.trades
            : defaultTrades,
        market: { ...DEFAULT_MARKET_DATA, ...parsed.market },
        shocks: { ...DEFAULT_SCENARIO_SHOCKS, ...parsed.shocks },
      }
    }
  } catch {
    // Ignore corrupted storage and fall back to defaults
  }

  return {
    apiBaseUrl: DEFAULT_API_BASE_URL,
    settings: defaultSettings,
    trades: defaultTrades,
    market: DEFAULT_MARKET_DATA,
    shocks: DEFAULT_SCENARIO_SHOCKS,
  }
}

export function App() {
  const initial = useMemo(() => loadPersistedWorkspace(), [])

  const [apiBaseUrl, setApiBaseUrl] = useState<string>(initial.apiBaseUrl)
  const [settings, setSettings] = useState<ValuationSettings>(initial.settings)
  const [trades, setTrades] = useState<Trade[]>(initial.trades)
  const [market, setMarket] = useState<MarketDataState>(initial.market)
  const [shocks, setShocks] = useState<ScenarioShocks>(initial.shocks)

  const [activeTab, setActiveTab] = useState<MainTab>('portfolio')
  const [selectedTradeId, setSelectedTradeId] = useState<string>(
    initial.trades[0]?.id || ''
  )
  const [settingsOpen, setSettingsOpen] = useState(false)

  const [serverStatus, setServerStatus] = useState<ServerStatus>('checking')
  const [healthInfo, setHealthInfo] = useState<V2HealthResponse | null>(null)
  const [serverError, setServerError] = useState<string | null>(null)

  const [running, setRunning] = useState(false)
  const [runError, setRunError] = useState<string | null>(null)
  const [response, setResponse] = useState<V2ValuateResponse | null>(null)
  const [previousResponse, setPreviousResponse] =
    useState<V2ValuateResponse | null>(null)

  const display = useDisplayPreferences()
  const isDark = display.resolvedTheme === 'dark'

  useEffect(() => {
    const payload: PersistedWorkspace = {
      apiBaseUrl,
      settings,
      trades,
      market,
      shocks,
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch {
      // Ignore storage quota errors
    }
  }, [apiBaseUrl, settings, trades, market, shocks])

  const verifyServer = useCallback(async (urlToCheck: string) => {
    setServerStatus('checking')
    setServerError(null)
    try {
      const info = await checkOreHealth(urlToCheck)
      setHealthInfo(info)
      setServerStatus('connected')
      return info
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'ORE 서버 연결 확인 실패'
      setHealthInfo(null)
      setServerStatus('error')
      setServerError(msg)
      throw err
    }
  }, [])

  useEffect(() => {
    verifyServer(apiBaseUrl).catch(() => {})
  }, [apiBaseUrl, verifyServer])

  const generatedPreview = useMemo(() => {
    try {
      return {
        files: generateOreFiles(trades, market, settings, shocks),
        error: null as string | null,
      }
    } catch (err) {
      return {
        files: {} as Record<string, string>,
        error: err instanceof Error ? err.message : 'XML 생성 오류',
      }
    }
  }, [trades, market, settings, shocks])

  const handleRunValuation = useCallback(async () => {
    if (running) return
    setRunError(null)

    let files: Record<string, string>
    try {
      files = generateOreFiles(trades, market, settings, shocks)
    } catch (err) {
      setRunError(err instanceof Error ? err.message : '입력값 검증 실패')
      return
    }

    setRunning(true)
    try {
      const res = await valuateWithOre(apiBaseUrl, files, 'ore.xml')
      if (response?.success) {
        setPreviousResponse(response)
      }
      setResponse(res)

      if (res.success) {
        setActiveTab('results')
      } else {
        setRunError(res.error || 'ORE 평가가 실패했습니다.')
      }
    } catch (err) {
      setRunError(err instanceof Error ? err.message : '평가 요청 중 오류 발생')
    } finally {
      setRunning(false)
    }
  }, [running, trades, market, settings, shocks, apiBaseUrl, response])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        handleRunValuation()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleRunValuation])

  const handleExportWorkspace = () => {
    const data = {
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      trades,
      market,
      shocks,
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ore-pricer-workspace-${settings.asofDate}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleImportWorkspace = (jsonText: string) => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<PersistedWorkspace>
      if (parsed.settings) {
        setSettings({ ...createDefaultValuationSettings(), ...parsed.settings })
      }
      if (Array.isArray(parsed.trades) && parsed.trades.length > 0) {
        setTrades(parsed.trades)
        setSelectedTradeId(parsed.trades[0].id)
      }
      if (parsed.market) {
        setMarket({ ...DEFAULT_MARKET_DATA, ...parsed.market })
      }
      if (parsed.shocks) {
        setShocks({ ...DEFAULT_SCENARIO_SHOCKS, ...parsed.shocks })
      }
      setRunError(null)
    } catch {
      setRunError('유효하지 않은 워크스페이스 JSON 파일입니다.')
    }
  }

  const handleResetDefaults = () => {
    const nextSettings = createDefaultValuationSettings()
    const nextTrades = createDefaultTrades(nextSettings.asofDate)
    setSettings(nextSettings)
    setTrades(nextTrades)
    setMarket(DEFAULT_MARKET_DATA)
    setShocks(DEFAULT_SCENARIO_SHOCKS)
    setSelectedTradeId(nextTrades[0].id)
    setResponse(null)
    setPreviousResponse(null)
    setRunError(null)
  }

  const activeTradeCount = trades.filter((t) => t.enabled).length

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <HeaderBar
        settings={settings}
        onChangeSettings={setSettings}
        serverStatus={serverStatus}
        healthInfo={healthInfo}
        serverError={serverError}
        onOpenSettings={() => setSettingsOpen(true)}
        onRunValuation={handleRunValuation}
        running={running}
        activeTradeCount={activeTradeCount}
        resolvedTheme={display.resolvedTheme}
        onToggleTheme={display.toggleTheme}
        fontScale={display.fontScale}
        onStepFontScale={display.stepFontScale}
        canDecreaseFont={display.canDecreaseFont}
        canIncreaseFont={display.canIncreaseFont}
      />

      <nav className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 sm:px-6">
          {(
            [
              {
                id: 'portfolio',
                label: '포트폴리오',
                icon: Briefcase,
              },
              {
                id: 'market',
                label: '시장데이터 & 시나리오',
                icon: LineChartIcon,
              },
              {
                id: 'results',
                label: '평가 결과',
                icon: BarChart3,
              },
              {
                id: 'debug',
                label: '생성 XML & 로그',
                icon: Code2,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 border-b-2 px-4 py-3 text-xs font-semibold whitespace-nowrap transition sm:text-sm ${
                  isActive
                    ? 'border-indigo-600 text-indigo-700 dark:border-indigo-400 dark:text-indigo-400'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
              </button>
            )
          })}
        </div>
      </nav>

      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
        {runError && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-200">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
              <span>{runError}</span>
            </div>
            <div className="flex items-center gap-2">
              {response?.logs && (
                <button
                  type="button"
                  onClick={() => setActiveTab('debug')}
                  className="rounded-md bg-rose-700 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-800 dark:bg-rose-600 dark:hover:bg-rose-500"
                >
                  로그 보기
                </button>
              )}
              <button
                type="button"
                onClick={() => setRunError(null)}
                className="rounded-md border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-700 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950"
              >
                닫기
              </button>
            </div>
          </div>
        )}

        {activeTab === 'portfolio' && (
          <PortfolioTab
            trades={trades}
            selectedTradeId={selectedTradeId}
            asofDate={settings.asofDate}
            spotUsdVnd={market.fxSpotUsdVnd * (1 + shocks.fxSpotPct / 100)}
            onSelectTrade={setSelectedTradeId}
            onChangeTrades={setTrades}
          />
        )}

        {activeTab === 'market' && (
          <MarketDataTab
            market={market}
            shocks={shocks}
            asofDate={settings.asofDate}
            isDark={isDark}
            onChangeMarket={setMarket}
            onChangeShocks={setShocks}
          />
        )}

        {activeTab === 'results' && (
          <ResultsTab
            response={response}
            previousResponse={previousResponse}
            trades={trades}
            asofDate={settings.asofDate}
            baseCurrency={settings.baseCurrency}
            spotUsdVnd={market.fxSpotUsdVnd}
            shocks={shocks}
            isDark={isDark}
            onRunValuation={handleRunValuation}
            onOpenLogs={() => setActiveTab('debug')}
          />
        )}

        {activeTab === 'debug' && (
          <XmlDebugTab
            generatedFiles={generatedPreview.files}
            generationError={generatedPreview.error}
            response={response}
          />
        )}
      </main>

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        apiBaseUrl={apiBaseUrl}
        onSaveApiBaseUrl={(next) => setApiBaseUrl(next)}
        onTestConnection={verifyServer}
        onExportWorkspace={handleExportWorkspace}
        onImportWorkspace={handleImportWorkspace}
        onResetDefaults={handleResetDefaults}
        themeMode={display.themeMode}
        systemTheme={display.systemTheme}
        onChangeThemeMode={display.setThemeMode}
        fontScale={display.fontScale}
        onChangeFontScale={display.setFontScale}
      />
    </div>
  )
}

export default App
