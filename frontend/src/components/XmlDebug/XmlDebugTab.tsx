import { useMemo, useState } from 'react'
import { Check, Copy, Download, FileCode2, FileSpreadsheet, Terminal } from 'lucide-react'
import {
  detectLanguage,
  highlightLines,
  TOKEN_CLASS_MAP,
} from '../../lib/syntaxHighlight'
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

  const currentFilename =
    section === 'inputs'
      ? activeInputName || 'input.xml'
      : section === 'logs'
        ? 'ore-execution.log'
        : activeOutputName || 'output.csv'

  const currentContent =
    section === 'inputs'
      ? generationError || generatedFiles[activeInputName] || ''
      : section === 'logs'
        ? response?.logs || '아직 실행된 ORE 로그가 없습니다.'
        : (response?.rawOutputs && response.rawOutputs[activeOutputName]) ||
          '출력 CSV 파일이 아직 없습니다.'

  const language = useMemo(
    () => (generationError && section === 'inputs' ? 'plain' : detectLanguage(currentFilename)),
    [currentFilename, generationError, section]
  )

  const highlightedLines = useMemo(
    () => highlightLines(currentContent, language),
    [currentContent, language]
  )

  const lineCount = highlightedLines.length
  const byteSizeKb = (new Blob([currentContent]).size / 1024).toFixed(1)

  const handleCopy = async () => {
    await navigator.clipboard.writeText(currentContent)
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1500)
  }

  const handleDownload = () => {
    const blob = new Blob([currentContent], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = currentFilename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const activeFileList = section === 'inputs' ? inputNames : outputNames

  return (
    <section
      aria-label="생성 XML 및 ORE 로그 뷰어"
      className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div
          role="tablist"
          aria-label="디버그 파일 유형"
          className="flex flex-wrap items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-800/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === 'inputs'}
            onClick={() => setSection('inputs')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              section === 'inputs'
                ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <FileCode2 className="h-3.5 w-3.5" />
            <span>자동 생성 XML / Market</span>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {inputNames.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={section === 'logs'}
            onClick={() => setSection('logs')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              section === 'logs'
                ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Terminal className="h-3.5 w-3.5" />
            <span>ORE 실행 로그</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={section === 'outputs'}
            onClick={() => setSection('outputs')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 ${
              section === 'outputs'
                ? 'bg-white text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>원본 CSV 출력</span>
            <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {outputNames.length}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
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
            className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span>다운로드</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 divide-y divide-slate-200 dark:divide-slate-800 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {section !== 'logs' && (
          <aside className="bg-slate-50/70 dark:bg-slate-900/60 lg:col-span-3">
            <div className="border-b border-slate-200/80 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:text-slate-400">
              파일 목록 ({activeFileList.length})
            </div>
            {activeFileList.length === 0 ? (
              <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                표시할 파일이 없습니다. 평가를 실행하면 출력 파일이 생성됩니다.
              </div>
            ) : (
              <div
                role="listbox"
                aria-label="파일 선택"
                className="flex flex-wrap divide-slate-200/60 p-2 dark:divide-slate-800 lg:flex-col lg:divide-y lg:p-0"
              >
                {activeFileList.map((name) => {
                  const isActive =
                    section === 'inputs'
                      ? name === activeInputName
                      : name === activeOutputName
                  return (
                    <button
                      key={name}
                      type="button"
                      role="option"
                      aria-selected={isActive}
                      onClick={() =>
                        section === 'inputs'
                          ? setSelectedInput(name)
                          : setSelectedOutput(name)
                      }
                      className={`border-l-[3px] px-3.5 py-2.5 text-left font-mono text-xs transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 ${
                        isActive
                          ? 'border-l-indigo-600 bg-white font-semibold text-indigo-700 dark:border-l-indigo-400 dark:bg-slate-800/80 dark:text-indigo-300'
                          : 'border-l-transparent text-slate-700 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      {name}
                    </button>
                  )
                })}
              </div>
            )}
          </aside>
        )}

        <div
          className={`code-surface flex flex-col bg-slate-950 ${
            section === 'logs' ? 'lg:col-span-12' : 'lg:col-span-9'
          }`}
        >
          <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-4 py-2 text-[11px] text-slate-400">
            <div className="flex items-center gap-2">
              <span className="font-mono font-semibold text-slate-200">
                {currentFilename}
              </span>
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] uppercase text-slate-400">
                {language}
              </span>
            </div>
            <span className="font-mono tabular-nums">
              {lineCount.toLocaleString()} lines · {byteSizeKb} KB
            </span>
          </div>
          <div className="max-h-[580px] overflow-auto p-3 font-mono text-xs leading-relaxed">
            <table className="w-full border-collapse">
              <tbody>
                {highlightedLines.map((tokens, lineIdx) => (
                  <tr key={lineIdx} className="hover:bg-slate-900/70">
                    <td
                      aria-hidden="true"
                      className="w-10 select-none pr-3 text-right align-top text-slate-600 tabular-nums"
                    >
                      {lineIdx + 1}
                    </td>
                    <td className="whitespace-pre text-slate-100">
                      {tokens.length === 0
                        ? '\u00A0'
                        : tokens.map((tok, tokIdx) => (
                            <span
                              key={tokIdx}
                              className={TOKEN_CLASS_MAP[tok.kind]}
                            >
                              {tok.text}
                            </span>
                          ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  )
}
