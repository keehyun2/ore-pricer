import { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import { Tabs, Tab } from '../Tabs'
import FileSelector from '../InputEditor/FileSelector'
import FileEditor from '../InputEditor/FileEditor'
import NPVDisplay from '../../components/Output/NPVDisplay'
import CashflowsTable from '../../components/Output/CashflowsTable'
import LogViewer from '../../components/Output/LogViewer'
import OutputFileSelector from '../Output/OutputFileSelector'
import OutputFileViewer from '../Output/OutputFileViewer'
import Button from '../ui/Button'
import EditorActions from '../InputEditor/EditorActions'
import { api } from '../../services/api'
import { THEME_OPTIONS } from '../InputEditor/CodeEditor'
import { BUTTON_LABELS } from '../../constants/ui'
import { useTheme } from '../../contexts/ThemeContext'

// FxForward example files (key files to show first in the list)
const FX_FORWARD_FILES = ['ore.xml', 'portfolio.xml']

// FxForward example description
const FX_FORWARD_DESCRIPTION = (
  <div className="rounded-lg bg-green-50 p-4 text-sm">
    <h3 className="mb-2 font-semibold text-green-900">FX Forward NPV Calculation</h3>
    <p className="mb-2 text-green-800">
      This example calculates the Net Present Value (NPV) of FX Forward contracts using market data
      and curve configurations.
    </p>
    <p className="text-green-700">
      FX Forwards are derivative instruments that lock in an exchange rate for a future date.
    </p>
  </div>
)

function FxForwardApp({ example }) {
  const { prismTheme, setPrismTheme } = useTheme()
  const [filteredFiles, setFilteredFiles] = useState([])
  const [selectedFile, setSelectedFile] = useState('')
  const [activeTab, setActiveTab] = useState('Input Files')
  const [results, setResults] = useState(null)
  const [running, setRunning] = useState(false)
  const [editorKey, setEditorKey] = useState(0)
  const [resetting, setResetting] = useState(false)
  const [showLog, setShowLog] = useState(false)
  const [hasFileChanges, setHasFileChanges] = useState(false)
  const [fileSaving, setFileSaving] = useState(false)
  const [saveTrigger, setSaveTrigger] = useState(0)
  const [resetTrigger, setResetTrigger] = useState(0)
  const [selectedOutputFile, setSelectedOutputFile] = useState('parsed')
  const [outputFileContent, setOutputFileContent] = useState(null)
  const [loadingOutputFile, setLoadingOutputFile] = useState(false)

  useEffect(() => {
    loadFiles()
  }, [example])

  useEffect(() => {
    setResults(null)
    setShowLog(false)
    setSelectedOutputFile('parsed')
    setOutputFileContent(null)
    setSelectedFile('')
  }, [example])

  useEffect(() => {
    const loadOutputFile = async () => {
      if (selectedOutputFile === 'parsed' || !results?.success) {
        setOutputFileContent(null)
        return
      }

      setLoadingOutputFile(true)
      try {
        const content = await api.getOutputFile(example, selectedOutputFile)
        setOutputFileContent(content)
      } catch (error) {
        console.error('Failed to load output file:', error)
        setOutputFileContent('Failed to load file content')
      } finally {
        setLoadingOutputFile(false)
      }
    }

    loadOutputFile()
  }, [selectedOutputFile, results, example])

  const loadFiles = async () => {
    try {
      const fileList = await api.getInputFiles(example)
      // Filter to show FxForward related files first, then others
      const fxFwdFiles = fileList.filter((f) =>
        FX_FORWARD_FILES.some((fxFile) => f.includes(fxFile))
      )
      const otherFiles = fileList.filter(
        (f) => !FX_FORWARD_FILES.some((fxFile) => f.includes(fxFile))
      )
      setFilteredFiles([...fxFwdFiles, ...otherFiles])

      // Set default selected file: prefer portfolio files, then ore.xml
      if (!selectedFile) {
        const portfolioFile = fileList.find((f) => f.includes('portfolio'))
        const defaultFile = portfolioFile || fileList[0]
        setSelectedFile(defaultFile || '')
      }
    } catch (error) {
      console.error('Failed to load files:', error)
    }
  }

  const handleRun = async () => {
    setRunning(true)
    setShowLog(false)
    setActiveTab('Output Results')
    try {
      const result = await api.runORE(example)
      setResults(result)
    } catch (error) {
      setResults({
        success: false,
        error: error.message,
        logs: 'Failed to execute ORE',
      })
    } finally {
      setRunning(false)
    }
  }

  const handleSave = () => {
    setEditorKey((prev) => prev + 1)
  }

  const handleResetAll = async () => {
    if (!confirm('Reset all input files to original? This will discard all your changes.')) {
      return
    }
    setResetting(true)
    try {
      await api.resetInputFiles(example)
      setEditorKey((prev) => prev + 1)
      setResults(null)
    } catch (error) {
      alert('Failed to reset files: ' + error.message)
    } finally {
      setResetting(false)
    }
  }

  const handleFileSelect = (file) => {
    setSelectedFile(file)
    setHasFileChanges(false)
  }

  const handleFileSave = () => {
    setFileSaving(true)
    setSaveTrigger((prev) => prev + 1)
  }

  const handleFileReset = () => {
    setResetTrigger((prev) => prev + 1)
  }

  return (
    <Tabs activeTab={activeTab} onChange={setActiveTab}>
      <Tab label="Input Files">
        <div className="flex flex-col">
          {FX_FORWARD_DESCRIPTION}
          <div className="mx-auto flex h-[calc(100vh-104px-120px)] w-full max-w-full">
            <FileSelector
              files={filteredFiles}
              selected={selectedFile}
              onSelect={handleFileSelect}
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex items-center justify-between border-b bg-gray-50 px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">{selectedFile}</span>
                  <select
                    value={prismTheme}
                    onChange={(e) => setPrismTheme(e.target.value)}
                    className="rounded border border-gray-300 bg-white px-2 py-1 text-xs"
                  >
                    {THEME_OPTIONS.map((theme) => (
                      <option key={theme.id} value={theme.id}>
                        {theme.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex gap-2">
                  <EditorActions
                    hasChanges={hasFileChanges}
                    saving={fileSaving}
                    onSave={handleFileSave}
                    onReset={handleFileReset}
                  />
                  <Button variant="warning" onClick={handleResetAll} disabled={resetting}>
                    {resetting ? BUTTON_LABELS.resetting : BUTTON_LABELS.resetAll}
                  </Button>
                  <Button variant="success" onClick={handleRun} disabled={running}>
                    {running ? BUTTON_LABELS.running : BUTTON_LABELS.runValuation}
                  </Button>
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-3">
                {selectedFile && (
                  <FileEditor
                    key={`${selectedFile}-${editorKey}`}
                    example={example}
                    filename={selectedFile}
                    editorKey={editorKey}
                    onSave={handleSave}
                    showHeader={false}
                    prismTheme={prismTheme}
                    onHasChangesChange={setHasFileChanges}
                    saveTrigger={saveTrigger}
                    resetTrigger={resetTrigger}
                    onSaveComplete={() => setFileSaving(false)}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </Tab>

      <Tab label="Output Results">
        <div className="mx-auto flex h-[calc(100vh-104px-120px)] w-full max-w-full">
          <OutputFileSelector selected={selectedOutputFile} onSelect={setSelectedOutputFile} />
          <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
            {running && (
              <div className="flex h-full items-center justify-center">
                <div className="text-center">
                  <div className="border-3 mx-auto mb-4 size-10 animate-spin rounded-full border-gray-300 border-t-blue-600"></div>
                  <p>Running ORE valuation...</p>
                </div>
              </div>
            )}

            {!running && !results && (
              <div className="flex h-full items-center justify-center text-gray-600">
                <div className="text-center">
                  <p>No results available.</p>
                  <p>Run the valuation from the Input Files tab first.</p>
                </div>
              </div>
            )}

            {!running && results && (
              <>
                {!results.success && (
                  <div className="m-4 rounded-xl border border-red-200 bg-red-100 p-6">
                    <h3 className="m-0 mb-4 text-red-800">Execution Failed</h3>
                    <LogViewer logs={results.logs} error={results.error} />
                  </div>
                )}

                {results.success && !results.results && (
                  <div className="m-4 rounded-xl border border-green-200 bg-green-50 p-6">
                    <h3 className="m-0 mb-4 text-green-800">Execution Completed Successfully</h3>
                    <p className="text-green-700">
                      This example does not produce NPV output. Check the log below for details.
                    </p>
                    <div className="mt-4">
                      <Button variant="secondary" onClick={() => setShowLog(!showLog)}>
                        {showLog ? 'Hide Log' : 'Show Log'}
                      </Button>
                    </div>
                    {showLog && <LogViewer logs={results.logs} />}
                  </div>
                )}

                {results.success && results.results && selectedOutputFile === 'parsed' && (
                  <div className="flex-1 overflow-y-auto p-4">
                    <div className="mb-4 flex items-center justify-between">
                      <h2 className="m-0 text-xl font-semibold">Valuation Results</h2>
                      <Button variant="secondary" onClick={() => setShowLog(!showLog)}>
                        {showLog ? 'Hide Log' : 'Show Log'}
                      </Button>
                    </div>
                    <NPVDisplay data={results.results.npv} />
                    <CashflowsTable flows={results.results.flows} />
                    {showLog && <LogViewer logs={results.logs} />}
                  </div>
                )}

                {results.success && selectedOutputFile !== 'parsed' && (
                  <>
                    {loadingOutputFile ? (
                      <div className="flex h-full items-center justify-center">
                        <div className="text-center">
                          <div className="border-3 mx-auto mb-4 size-10 animate-spin rounded-full border-gray-300 border-t-blue-600"></div>
                          <p>Loading file...</p>
                        </div>
                      </div>
                    ) : (
                      <OutputFileViewer filename={selectedOutputFile} content={outputFileContent} />
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </Tab>
    </Tabs>
  )
}

FxForwardApp.propTypes = {
  example: PropTypes.string.isRequired,
}

export default FxForwardApp
