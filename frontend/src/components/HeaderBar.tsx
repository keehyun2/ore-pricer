import { Activity, Loader2, Moon, Play, Settings, Sun } from 'lucide-react'
import { getTodayBusinessDate } from '../lib/finance'
import {
  FONT_SCALE_LABELS,
  type FontScale,
  type ResolvedTheme,
} from '../lib/useDisplayPreferences'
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
  resolvedTheme: ResolvedTheme
  onToggleTheme: () => void
  fontScale: FontScale
  onStepFontScale: (delta: -1 | 1) => void
  canDecreaseFont: boolean
  canIncreaseFont: boolean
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
  resolvedTheme,
  onToggleTheme,
  fontScale,
  onStepFontScale,
  canDecreaseFont,
  canIncreaseFont,
}: HeaderBarProps) {
  const statusBadge =
    serverStatus === 'connected'
      ? {
          dot: 'bg-emerald-500',
          box: 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300 dark:hover:bg-emerald-950',
          label: `ORE 연결됨 (${healthInfo?.mode === 'docker' ? 'Docker' : 'Binary'})`,
        }
      : serverStatus === 'checking'
        ? {
            dot: 'bg-amber-400 animate-pulse',
            box: 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800/70 dark:bg-amber-950/60 dark:text-amber-300 dark:hover:bg-amber-950',
            label: '연결 확인 중...',
          }
        : {
            dot: 'bg-rose-500',
            box: 'border-rose-200 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950',
            label: '서버 연결 안됨',
          }

  const isDark = resolvedTheme === 'dark'

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 sm:text-lg">
                ORE Pricer
              </h1>
              <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                USD/VND
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              FX Forward &amp; VND 국채 평가 · 서버 ORE 엔진 연동
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800/80">
            <label className="flex items-center gap-2">
              <span className="font-medium text-slate-500 dark:text-slate-400">
                평가기준일
              </span>
              <input
                type="date"
                value={settings.asofDate}
                onChange={(e) =>
                  onChangeSettings({ ...settings, asofDate: e.target.value })
                }
                className="bg-transparent font-mono text-xs font-semibold text-slate-800 focus:outline-none dark:text-slate-100"
              />
            </label>
            <button
              type="button"
              onClick={() =>
                onChangeSettings({
                  ...settings,
                  asofDate: getTodayBusinessDate(),
                })
              }
              title="오늘 영업일로 설정 (주말은 직전 금요일)"
              className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-indigo-500 dark:hover:text-indigo-300"
            >
              오늘
            </button>
          </div>

          <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs dark:border-slate-700 dark:bg-slate-800/80">
            <span className="px-2 font-medium text-slate-500 dark:text-slate-400">
              기준통화
            </span>
            {(['VND', 'USD'] as Currency[]).map((ccy) => (
              <button
                key={ccy}
                type="button"
                onClick={() =>
                  onChangeSettings({ ...settings, baseCurrency: ccy })
                }
                className={`rounded-md px-2.5 py-1 font-semibold transition ${
                  settings.baseCurrency === ccy
                    ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {ccy}
              </button>
            ))}
          </div>

          {/* Font Scale & Dark Mode Controls */}
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/80">
            <button
              type="button"
              onClick={() => onStepFontScale(-1)}
              disabled={!canDecreaseFont}
              title={`글자 축소 (현재 ${FONT_SCALE_LABELS[fontScale].pct})`}
              aria-label="글자 크기 축소"
              className="rounded-md px-2 py-1 text-xs font-bold text-slate-600 transition hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white"
            >
              A-
            </button>
            <button
              type="button"
              onClick={() => onStepFontScale(1)}
              disabled={!canIncreaseFont}
              title={`글자 확대 (현재 ${FONT_SCALE_LABELS[fontScale].pct})`}
              aria-label="글자 크기 확대"
              className="rounded-md px-2 py-1 text-xs font-bold text-slate-600 transition hover:bg-white hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white"
            >
              A+
            </button>
            <span
              aria-hidden="true"
              className="mx-0.5 h-3.5 w-px bg-slate-200 dark:bg-slate-700"
            />
            <button
              type="button"
              onClick={onToggleTheme}
              title={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
              aria-label={isDark ? '라이트 모드로 전환' : '다크 모드로 전환'}
              className="rounded-md p-1.5 text-slate-600 transition hover:bg-white hover:text-slate-900 dark:text-amber-300 dark:hover:bg-slate-900 dark:hover:text-amber-200"
            >
              {isDark ? (
                <Sun className="h-3.5 w-3.5" />
              ) : (
                <Moon className="h-3.5 w-3.5" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            title={serverError || 'ORE 서버 URL 및 화면·워크스페이스 설정'}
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
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300 dark:bg-indigo-500 dark:hover:bg-indigo-400 dark:disabled:bg-slate-700 dark:disabled:text-slate-400 sm:text-sm"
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
