import { useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  Sun,
  Upload,
  X,
} from 'lucide-react'
import { DEFAULT_API_BASE_URL, PRODUCTION_API_URL } from '../data/defaults'
import {
  FONT_SCALE_LABELS,
  FONT_SCALE_ORDER,
  type FontScale,
  type ResolvedTheme,
  type ThemeMode,
} from '../lib/useDisplayPreferences'
import type { V2HealthResponse } from '../types/ore'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  apiBaseUrl: string
  onSaveApiBaseUrl: (nextUrl: string) => void
  onTestConnection: (urlToTest: string) => Promise<V2HealthResponse>
  onExportWorkspace: () => void
  onImportWorkspace: (jsonText: string) => void
  onResetDefaults: () => void
  themeMode: ThemeMode
  systemTheme: ResolvedTheme
  onChangeThemeMode: (next: ThemeMode) => void
  fontScale: FontScale
  onChangeFontScale: (next: FontScale) => void
}

export function SettingsModal({
  isOpen,
  onClose,
  apiBaseUrl,
  onSaveApiBaseUrl,
  onTestConnection,
  onExportWorkspace,
  onImportWorkspace,
  onResetDefaults,
  themeMode,
  systemTheme,
  onChangeThemeMode,
  fontScale,
  onChangeFontScale,
}: SettingsModalProps) {
  const [draftUrl, setDraftUrl] = useState(apiBaseUrl)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{
    ok: boolean
    message: string
  } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  const handleTest = async () => {
    setTesting(true)
    setTestResult(null)
    try {
      const info = await onTestConnection(draftUrl)
      setTestResult({
        ok: true,
        message: `연결 성공 · v${info.version} (${info.mode}, ${info.orePath})`,
      })
    } catch (err) {
      setTestResult({
        ok: false,
        message: err instanceof Error ? err.message : '연결 테스트 실패',
      })
    } finally {
      setTesting(false)
    }
  }

  const handleSave = () => {
    onSaveApiBaseUrl(draftUrl)
    onClose()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    onImportWorkspace(text)
    e.target.value = ''
  }

  const themeOptions: {
    id: ThemeMode
    label: string
    icon: typeof Monitor
  }[] = [
    {
      id: 'system',
      label: `시스템 (${systemTheme === 'dark' ? '다크' : '라이트'})`,
      icon: Monitor,
    },
    { id: 'light', label: '라이트', icon: Sun },
    { id: 'dark', label: '다크', icon: Moon },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm dark:bg-black/70">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            서버 연동 및 화면·워크스페이스 설정
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="설정 닫기"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          {/* Display Preferences */}
          <div>
            <h3 className="mb-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              화면 표시 설정
            </h3>
            <div className="space-y-3">
              <div>
                <span className="mb-1.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  테마
                </span>
                <div
                  role="group"
                  aria-label="테마 선택"
                  className="grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800/80"
                >
                  {themeOptions.map((opt) => {
                    const Icon = opt.icon
                    const isActive = themeMode === opt.id
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onChangeThemeMode(opt.id)}
                        className={`flex items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                          isActive
                            ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{opt.label}</span>
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <span className="mb-1.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  글자 크기
                </span>
                <div
                  role="group"
                  aria-label="글자 크기 선택"
                  className="grid grid-cols-4 gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-slate-800/80"
                >
                  {FONT_SCALE_ORDER.map((scale) => {
                    const isActive = fontScale === scale
                    const info = FONT_SCALE_LABELS[scale]
                    return (
                      <button
                        key={scale}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => onChangeFontScale(scale)}
                        className={`rounded-md px-2 py-1.5 text-xs font-semibold transition ${
                          isActive
                            ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                        }`}
                      >
                        {info.label}{' '}
                        <span className="font-mono text-[10px] opacity-75">
                          {info.pct}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              ORE API Base URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
                placeholder="https://api.no-1.top/ore/api"
                className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleTest}
                disabled={testing}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`}
                />
                <span>테스트</span>
              </button>
            </div>

            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setDraftUrl(PRODUCTION_API_URL)}
                className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                운영 서버 ({PRODUCTION_API_URL})
              </button>
              <button
                type="button"
                onClick={() => setDraftUrl('/api')}
                className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                로컬 프록시 (/api)
              </button>
              <button
                type="button"
                onClick={() => setDraftUrl(DEFAULT_API_BASE_URL)}
                className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                환경 기본값
              </button>
            </div>

            {testResult && (
              <div
                className={`mt-2.5 flex items-start gap-2 rounded-lg border p-2.5 text-xs ${
                  testResult.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300'
                }`}
              >
                {testResult.ok ? (
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                ) : (
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                )}
                <span>{testResult.message}</span>
              </div>
            )}
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              포트폴리오 &amp; 시장데이터 백업/복원 (JSON)
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportWorkspace}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Download className="h-3.5 w-3.5" />
                <span>JSON 내보내기</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>JSON 불러오기</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      '포트폴리오와 시장데이터를 기본 검증 샘플로 초기화할까요?'
                    )
                  ) {
                    onResetDefaults()
                    onClose()
                  }
                }}
                className="ml-auto flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800/70 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-950"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>샘플 초기화</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 rounded-b-2xl border-t border-slate-200 bg-slate-50 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/60">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
          >
            저장
          </button>
        </div>
      </div>
    </div>
  )
}
