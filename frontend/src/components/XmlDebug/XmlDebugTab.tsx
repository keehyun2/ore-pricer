import { useMemo, useState } from 'react'
import { Check, Copy, Download, FileCode2, Terminal } from 'lucide-react'
import type { V2ValuateResponse } from '../../types/ore'

interface XmlDebugTabProps {
  generatedFiles: Record<string, string>
  generationError: string | null
  response: V2ValuateResponse | null
}

export function XmlDebugTab({
  generatedFiles,
  generationError,
  response,
}: XmlDebugTabProps) {
  const [section, setSection] = useState<'inputs' | 'logs' | 'outputs'>('inputs')
  const inputNames = useMemo(() => Object.keys(generatedFiles), [generatedFiles])
  const outputNames = useMemo(
    () => Object.keys(response?.rawOutputs || {}),
    [response]
  )
  const [selectedInput, setSelectedInput] = useState<string>('portfolio.xml')
  const [selectedOutput, setSelectedOutput] = useState<string>('npv.csv')
  const [copied, setCopied] = useState(false)

  const activeInputName = inputNames.includes(selectedInput)
    ? selectedInput
    : inputNames[0] || ''
  const activeOutputName = outputNames.includes(selectedOutput)
    ? selectedOutput
    : outputNames[0] || ''

  const currentContent =
    section === 'inputs'
      ? generationError || generatedFiles[activeInputName] || ''
      : section === 'logs'
        ? response?.logs || '아직 실행된 ORE 로그가 없습니다.'
        : (response?.rawOutputs && response.rawOutputs[activeOutputName]) ||
          '출력 CSV 파일이 아직 없습니다.'

  const handleCopy = async () => {
    await navigator.clipboard.writeText(currentContent)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  const handleDownload = () => {
    const filename =
      section === 'inputs'
        ? activeInputName || 'input.xml'
        : section === 'logs'
          ? 'log.txt'
          : activeOutputName || 'output.csv'
    const blob = new Blob([currentContent], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSection('inputs')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              section === 'inputs'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <FileCode2 className="h-3.5 w-3.5" />
            <span>자동 생성 XML / Market ({inputNames.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('logs')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              section === 'logs'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>ORE 실행 로그</span>
          </button>
          <button
            type="button"
            onClick={() => setSection('outputs')}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              section === 'outputs'
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>원본 CSV 출력 ({outputNames.length})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>복사됨</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>복사</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>다운로드</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {section !== 'logs' && (
          <aside className="border-b border-slate-200 bg-slate-50 p-3 lg:col-span-3 lg:border-b-0 lg:border-r">
            <div className="flex flex-wrap gap-1.5 lg:flex-col">
              {(section === 'inputs' ? inputNames : outputNames).map((name) => {
                const isActive =
                  section === 'inputs'
                    ? name === activeInputName
                    : name === activeOutputName
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() =>
                      section === 'inputs'
                        ? setSelectedInput(name)
                        : setSelectedOutput(name)
                    }
                    className={`rounded-lg px-3 py-2 text-left font-mono text-xs font-medium transition ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-slate-200/70'
                    }`}
                  >
                    {name}
                  </button>
                )
              })}
            </div>
          </aside>
        )}

        <div
          className={
            section === 'logs' ? 'lg:col-span-12' : 'lg:col-span-9'
          }
        >
          <pre className="max-h-[600px] overflow-auto bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-100">
            {currentContent}
          </pre>
        </div>
      </div>
    </div>
  )
}
