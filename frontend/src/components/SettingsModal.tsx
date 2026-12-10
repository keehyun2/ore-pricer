import { useRef, useState } from 'react'
import {
  CheckCircle2,
  Download,
  RefreshCw,
  RotateCcw,
  Upload,
  X,
  AlertCircle,
} from 'lucide-react'
import { DEFAULT_API_BASE_URL, PRODUCTION_API_URL } from '../data/defaults'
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">
            서버 연동 및 워크스페이스 설정
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              ORE API Base URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={draftUrl}
                onChange={(e) => setDraftUrl(e.target.value)}
                placeholder="https://api.no-1.top/ore/api"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                onClick={handleTest}
                disabled={testing}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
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
                className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
              >
                운영 서버 ({PRODUCTION_API_URL})
              </button>
              <button
                type="button"
                onClick={() => setDraftUrl('/api')}
                className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
              >
                로컬 프록시 (/api)
              </button>
              <button
                type="button"
                onClick={() => setDraftUrl(DEFAULT_API_BASE_URL)}
                className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-200"
              >
                환경 기본값
              </button>
            </div>

            {testResult && (
              <div
                className={`mt-2.5 flex items-start gap-2 rounded-lg border p-2.5 text-xs ${
                  testResult.ok
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                    : 'border-rose-200 bg-rose-50 text-rose-800'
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

          <div className="border-t border-slate-200 pt-4">
            <h3 className="mb-2 text-xs font-semibold text-slate-700">
              포트폴리오 &amp; 시장데이터 백업/복원 (JSON)
            </h3>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportWorkspace}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>JSON 내보내기</span>
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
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
                className="ml-auto flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>샘플 초기화</span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            취소
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            저장
          </button>
        </div>
      </div>
    </div>
  )
}
