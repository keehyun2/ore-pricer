export type TokenKind =
  | 'plain'
  | 'comment'
  | 'pi'
  | 'punct'
  | 'tag'
  | 'attr'
  | 'string'
  | 'number'
  | 'error'
  | 'warn'
  | 'header'

export interface HighlightToken {
  kind: TokenKind
  text: string
}

export type HighlightLanguage = 'xml' | 'log' | 'csv' | 'market' | 'plain'

export function detectLanguage(filename: string): HighlightLanguage {
  const lower = filename.toLowerCase()
  if (lower.endsWith('.xml')) return 'xml'
  if (lower.endsWith('.log')) return 'log'
  if (lower.endsWith('.csv')) return 'csv'
  if (lower.endsWith('.txt')) return 'market'
  return 'plain'
}

export const TOKEN_CLASS_MAP: Record<TokenKind, string> = {
  plain: 'text-slate-100',
  comment: 'text-slate-500 italic',
  pi: 'text-fuchsia-300',
  punct: 'text-slate-500',
  tag: 'text-sky-400',
  attr: 'text-amber-300',
  string: 'text-emerald-300',
  number: 'text-violet-300',
  error: 'text-rose-400 font-semibold',
  warn: 'text-amber-300',
  header: 'text-sky-300 font-semibold',
}

function tokenizeXmlTagInterior(interior: string, out: HighlightToken[]) {
  // interior is between '<' or '</' and '>' or '/>'
  let i = 0

  // Tag name (up to first whitespace)
  const nameMatch = /^([^\s/]+)/.exec(interior)
  if (nameMatch) {
    out.push({ kind: 'tag', text: nameMatch[1] })
    i = nameMatch[1].length
  }

  // Remaining attributes, '=' and quoted strings
  const attrRe = /(\s+)|([^\s=]+)(\s*)(=)(\s*)("[^"]*"|'[^']*')|([^\s]+)/g
  attrRe.lastIndex = i
  let m: RegExpExecArray | null
  while ((m = attrRe.exec(interior)) !== null) {
    if (m[1]) {
      out.push({ kind: 'plain', text: m[1] })
    } else if (m[2] !== undefined) {
      out.push({ kind: 'attr', text: m[2] })
      if (m[3]) out.push({ kind: 'plain', text: m[3] })
      out.push({ kind: 'punct', text: m[4] })
      if (m[5]) out.push({ kind: 'plain', text: m[5] })
      out.push({ kind: 'string', text: m[6] })
    } else if (m[7]) {
      out.push({ kind: 'attr', text: m[7] })
    }
  }
}

function classifyXmlText(text: string): TokenKind {
  const trimmed = text.trim()
  if (!trimmed) return 'plain'
  // Numbers, percentages, or ISO dates (YYYY-MM-DD)
  if (/^[+-]?\d+(\.\d+)?([eE][+-]?\d+)?%?$/.test(trimmed)) return 'number'
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return 'number'
  return 'plain'
}

function tokenizeXmlLine(
  line: string,
  inComment: boolean
): { tokens: HighlightToken[]; inComment: boolean } {
  const tokens: HighlightToken[] = []
  let i = 0
  const len = line.length
  let commentOpen = inComment

  while (i < len) {
    if (commentOpen) {
      const endIdx = line.indexOf('-->', i)
      if (endIdx === -1) {
        tokens.push({ kind: 'comment', text: line.slice(i) })
        return { tokens, inComment: true }
      }
      tokens.push({ kind: 'comment', text: line.slice(i, endIdx + 3) })
      i = endIdx + 3
      commentOpen = false
      continue
    }

    const lt = line.indexOf('<', i)
    if (lt === -1) {
      const rest = line.slice(i)
      tokens.push({ kind: classifyXmlText(rest), text: rest })
      break
    }

    if (lt > i) {
      const textChunk = line.slice(i, lt)
      tokens.push({ kind: classifyXmlText(textChunk), text: textChunk })
    }

    if (line.startsWith('<!--', lt)) {
      const endIdx = line.indexOf('-->', lt + 4)
      if (endIdx === -1) {
        tokens.push({ kind: 'comment', text: line.slice(lt) })
        return { tokens, inComment: true }
      }
      tokens.push({ kind: 'comment', text: line.slice(lt, endIdx + 3) })
      i = endIdx + 3
      continue
    }

    if (line.startsWith('<?', lt)) {
      const endIdx = line.indexOf('?>', lt + 2)
      if (endIdx === -1) {
        tokens.push({ kind: 'pi', text: line.slice(lt) })
        break
      }
      tokens.push({ kind: 'pi', text: line.slice(lt, endIdx + 2) })
      i = endIdx + 2
      continue
    }

    // Regular start/end/self-closing tag
    const gt = line.indexOf('>', lt + 1)
    if (gt === -1) {
      tokens.push({ kind: 'plain', text: line.slice(lt) })
      break
    }

    const isClosing = line[lt + 1] === '/'
    const isSelfClosing = !isClosing && line[gt - 1] === '/'
    const openPunct = isClosing ? '</' : '<'
    const closePunct = isSelfClosing ? '/>' : '>'
    const interiorStart = lt + openPunct.length
    const interiorEnd = gt - (isSelfClosing ? 1 : 0)

    tokens.push({ kind: 'punct', text: openPunct })
    if (interiorEnd > interiorStart) {
      tokenizeXmlTagInterior(line.slice(interiorStart, interiorEnd), tokens)
    }
    tokens.push({ kind: 'punct', text: closePunct })

    i = gt + 1
  }

  return { tokens, inComment: commentOpen }
}

function tokenizeLogLine(line: string): HighlightToken[] {
  if (/\b(ERROR|FATAL|EXCEPTION|FAILED)\b/i.test(line)) {
    return [{ kind: 'error', text: line }]
  }
  if (/\b(WARNING|WARN|ALERT)\b/i.test(line)) {
    return [{ kind: 'warn', text: line }]
  }
  const tsMatch = /^(\[?\d{4}-\d{2}-\d{2}[T\s]\d{2}:\d{2}:\d{2}(?:\.\d+)?\]?)(.*)$/.exec(
    line
  )
  if (tsMatch) {
    return [
      { kind: 'comment', text: tsMatch[1] },
      { kind: 'plain', text: tsMatch[2] },
    ]
  }
  return [{ kind: 'plain', text: line }]
}

function tokenizeCsvLine(line: string, isHeader: boolean): HighlightToken[] {
  if (line.trimStart().startsWith('#')) {
    return [{ kind: 'comment', text: line }]
  }
  if (isHeader) {
    return [{ kind: 'header', text: line }]
  }
  const tokens: HighlightToken[] = []
  const parts = line.split(/(,)/)
  for (const part of parts) {
    if (part === ',') {
      tokens.push({ kind: 'punct', text: part })
    } else if (/^\s*[+-]?\d+(\.\d+)?([eE][+-]?\d+)?\s*$/.test(part)) {
      tokens.push({ kind: 'number', text: part })
    } else if (/^\s*\d{4}-\d{2}-\d{2}\s*$/.test(part)) {
      tokens.push({ kind: 'attr', text: part })
    } else {
      tokens.push({ kind: 'plain', text: part })
    }
  }
  return tokens
}

function tokenizeMarketLine(line: string): HighlightToken[] {
  if (line.trimStart().startsWith('#')) {
    return [{ kind: 'comment', text: line }]
  }
  // ORE market.txt / fixings.txt: YYYYMMDD  QUOTE_KEY  VALUE
  const m = /^(\s*)(\d{8}|\d{4}-\d{2}-\d{2})(\s+)(\S+)(\s+)([+-]?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)(\s*)$/.exec(
    line
  )
  if (m) {
    const out: HighlightToken[] = []
    if (m[1]) out.push({ kind: 'plain', text: m[1] })
    out.push({ kind: 'attr', text: m[2] })
    out.push({ kind: 'plain', text: m[3] })
    out.push({ kind: 'string', text: m[4] })
    out.push({ kind: 'plain', text: m[5] })
    out.push({ kind: 'number', text: m[6] })
    if (m[7]) out.push({ kind: 'plain', text: m[7] })
    return out
  }
  return [{ kind: 'plain', text: line }]
}

export function highlightLines(
  content: string,
  language: HighlightLanguage
): HighlightToken[][] {
  if (!content) return []
  const lines = content.split('\n')

  if (language === 'xml') {
    let inComment = false
    return lines.map((line) => {
      const res = tokenizeXmlLine(line, inComment)
      inComment = res.inComment
      return res.tokens
    })
  }

  if (language === 'log') {
    return lines.map(tokenizeLogLine)
  }

  if (language === 'csv') {
    let seenHeader = false
    return lines.map((line) => {
      const isComment = line.trimStart().startsWith('#')
      const isEmpty = line.trim().length === 0
      const isHeader = !seenHeader && !isComment && !isEmpty
      if (isHeader) seenHeader = true
      return tokenizeCsvLine(line, isHeader)
    })
  }

  if (language === 'market') {
    return lines.map(tokenizeMarketLine)
  }

  return lines.map((line) => [{ kind: 'plain', text: line }])
}
