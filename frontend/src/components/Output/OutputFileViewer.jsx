import { useState, useEffect } from 'react'
import PropTypes from 'prop-types'
import Editor from 'react-simple-code-editor'
import Prism from 'prismjs'
import 'prismjs/components/prism-markup'
import tomorrowCSS from 'prismjs/themes/prism-tomorrow.css?raw'
import okaidiaCSS from 'prismjs/themes/prism-okaidia.css?raw'
import coyCSS from 'prismjs/themes/prism-coy.css?raw'
import solarizedlightCSS from 'prismjs/themes/prism-solarizedlight.css?raw'
import defaultCSS from 'prismjs/themes/prism.css?raw'
import { useTheme } from '../../contexts/ThemeContext'

const THEME_BACKGROUNDS = {
  tomorrow: '#272822',
  okaidia: '#272822',
  coy: '#fff',
  solarizedlight: '#fdf6e3',
  default: '#f5f2f0',
}

const THEMES = {
  tomorrow: tomorrowCSS,
  okaidia: okaidiaCSS,
  coy: coyCSS,
  solarizedlight: solarizedlightCSS,
  default: defaultCSS,
}

function OutputFileViewer({ filename, content }) {
  const { prismTheme } = useTheme()
  const [key, setKey] = useState(0)

  useEffect(() => {
    // Remove any existing theme style
    const existing = document.getElementById('prism-output-theme-style')
    if (existing) existing.remove()

    // Add new theme style
    const css = THEMES[prismTheme] || THEMES.tomorrow
    const style = document.createElement('style')
    style.id = 'prism-output-theme-style'
    style.textContent = css
    document.head.appendChild(style)

    // Force re-render
    setKey((prev) => prev + 1)
  }, [prismTheme])

  const backgroundColor = THEME_BACKGROUNDS[prismTheme] || THEME_BACKGROUNDS.tomorrow

  if (!content) {
    return (
      <div className="flex h-full items-center justify-center text-gray-500">
        <p>No content available</p>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <div className="flex items-center border-b bg-gray-50 px-4 py-3">
        <span className="text-sm font-medium text-gray-700">{filename}</span>
      </div>
      <div className="h-full overflow-auto" style={{ backgroundColor }}>
        <Editor
          key={key}
          value={content}
          onValueChange={() => {}}
          highlight={(code) => Prism.highlight(code, Prism.languages.markup, 'markup')}
          disabled={true}
          padding={12}
          className="language-markup"
          style={{
            fontFamily: 'ui-monospace, monospace',
            fontSize: 13,
            lineHeight: 1.5,
            backgroundColor: 'transparent',
          }}
        />
      </div>
    </div>
  )
}

OutputFileViewer.propTypes = {
  filename: PropTypes.string.isRequired,
  content: PropTypes.string,
}

export default OutputFileViewer
