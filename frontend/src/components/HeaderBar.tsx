import { Activity, Play, Settings, Loader2 } from 'lucide-react'
import type { Currency, ValuationSettings, V2HealthResponse } from '../types/ore'

export type ServerStatus = 'checking' | 'connected' | 'error'

interface HeaderBarProps {
  settings: ValuationSettings
  onChangeSettings: (next: ValuationSettings) => void
  serverStatus: ServerStatus
  healthInfo: V2HealthResponse | null
  serverError: string | null
  onOpenSettings: () => void
  onRunValuation: () => void
  running: boolean
  activeTradeCount: number
}

export function HeaderBar({
  settings,
  onChangeSettings,
  serverStatus,
  healthInfo,
  serverError,
  onOpenSettings,
  onRunValuation,
  running,
  activeTradeCount,
}: HeaderBarProps) {
  const statusBadge =
    serverStatus === 'connected'
      ? {
          dot: 'bg-emerald-500',
          box: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100',
          label: `ORE 연결됨 (${healthInfo?.mode === 'docker' ? 'Docker' : 'Binary'})`,
        }
      : serverStatus === 'checking'
        ? {
            dot: 'bg-amber-400 animate-pulse',
            box: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100',
            label: '연결 확인 중...',
          }
        : {
            dot: 'bg-rose-500',
            box: 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100',
            label: '서버 연결 안됨',
          }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                ORE Pricer
              </h1>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                USD/VND
              </span>
            </div>
            <p className="text-xs text-slate-500">
              FX Forward &amp; VND 국채 평가 · 서버 ORE 엔진 연동
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          <label className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs">
            <span className="font-medium text-slate-500">평가기준일</span>
            <input
              type="date"
              value={settings.asofDate}
              onChange={(e) =>
                onChangeSettings({ ...settings, asofDate: e.target.value })
              }
              className="bg-transparent font-mono text-xs font-semibold text-slate-800 focus:outline-none"
            />
          </label>

          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs">
            <span className="px-2 font-medium text-slate-500">기준통화</span>
            {(['VND', 'USD'] as Currency[]).map((ccy) => (
              <button
                key={ccy}
                type="button"
                onClick={() =>
                  onChangeSettings({ ...settings, baseCurrency: ccy })
                }
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  settings.baseCurrency === ccy
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {ccy}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            title={serverError || 'ORE 서버 URL 및 워크스페이스 설정'}
            className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${statusBadge.box}`}
          >
            <span className={`h-2 w-2 rounded-full ${statusBadge.dot}`} />
            <span className="hidden sm:inline">{statusBadge.label}</span>
            <Settings className="h-3.5 w-3.5 opacity-75" />
          </button>

          <button
            type="button"
            onClick={onRunValuation}
            disabled={running || activeTradeCount === 0}
            title="평가 실행 (Ctrl + Enter)"
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 sm:text-sm"
          >
            {running ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>계산 중...</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 fill-current" />
                <span>평가 실행 ({activeTradeCount})</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  )
}
