import { useCallback, useEffect, useState } from 'react'

export type ThemeMode = 'system' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'
export type FontScale = 'sm' | 'md' | 'lg' | 'xl'

export const THEME_STORAGE_KEY = 'ore-pricer:theme'
export const FONT_SCALE_STORAGE_KEY = 'ore-pricer:font-scale'

export const FONT_SCALE_ORDER: FontScale[] = ['sm', 'md', 'lg', 'xl']

export const FONT_SCALE_LABELS: Record<FontScale, { label: string; pct: string }> = {
  sm: { label: '작게', pct: '88%' },
  md: { label: '보통', pct: '100%' },
  lg: { label: '크게', pct: '112%' },
  xl: { label: '아주 크게', pct: '125%' },
}

function getSystemTheme(): ResolvedTheme {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function readStoredTheme(): ThemeMode {
  try {
    const val = localStorage.getItem(THEME_STORAGE_KEY)
    if (val === 'light' || val === 'dark') return val
  } catch {
    // Ignore storage access errors
  }
  return 'system'
}

function readStoredFontScale(): FontScale {
  try {
    const val = localStorage.getItem(FONT_SCALE_STORAGE_KEY)
    if (val === 'sm' || val === 'md' || val === 'lg' || val === 'xl') return val
  } catch {
    // Ignore storage access errors
  }
  return 'md'
}

function applyThemeToDocument(mode: ThemeMode, resolved: ResolvedTheme) {
  if (typeof document === 'undefined') return
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]')
  if (meta) {
    meta.content = mode === 'system' ? 'light dark' : mode
  }
  document.documentElement.classList.toggle('dark', resolved === 'dark')
}

function applyFontScaleToDocument(scale: FontScale) {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.fontScale = scale
}

export function useDisplayPreferences() {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(readStoredTheme)
  const [systemTheme, setSystemTheme] = useState<ResolvedTheme>(getSystemTheme)
  const [fontScale, setFontScaleState] = useState<FontScale>(readStoredFontScale)

  const resolvedTheme: ResolvedTheme =
    themeMode === 'system' ? systemTheme : themeMode

  useEffect(() => {
    applyThemeToDocument(themeMode, resolvedTheme)
  }, [themeMode, resolvedTheme])

  useEffect(() => {
    applyFontScaleToDocument(fontScale)
  }, [fontScale])

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = (e: MediaQueryListEvent) => {
      setSystemTheme(e.matches ? 'dark' : 'light')
    }
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === THEME_STORAGE_KEY) {
        setThemeModeState(readStoredTheme())
      } else if (e.key === FONT_SCALE_STORAGE_KEY) {
        setFontScaleState(readStoredFontScale())
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const setThemeMode = useCallback((next: ThemeMode) => {
    setThemeModeState(next)
    try {
      if (next === 'system') {
        localStorage.removeItem(THEME_STORAGE_KEY)
      } else {
        localStorage.setItem(THEME_STORAGE_KEY, next)
      }
    } catch {
      // Ignore storage access errors
    }
  }, [])

  // Header 2-state toggle: flip currently rendered theme; revert to 'system' when matching OS
  const toggleTheme = useCallback(() => {
    const target: ResolvedTheme = resolvedTheme === 'dark' ? 'light' : 'dark'
    if (target === systemTheme) {
      setThemeMode('system')
    } else {
      setThemeMode(target)
    }
  }, [resolvedTheme, systemTheme, setThemeMode])

  const setFontScale = useCallback((next: FontScale) => {
    setFontScaleState(next)
    try {
      if (next === 'md') {
        localStorage.removeItem(FONT_SCALE_STORAGE_KEY)
      } else {
        localStorage.setItem(FONT_SCALE_STORAGE_KEY, next)
      }
    } catch {
      // Ignore storage access errors
    }
  }, [])

  const stepFontScale = useCallback(
    (delta: -1 | 1) => {
      const idx = FONT_SCALE_ORDER.indexOf(fontScale)
      const nextIdx = Math.max(0, Math.min(FONT_SCALE_ORDER.length - 1, idx + delta))
      setFontScale(FONT_SCALE_ORDER[nextIdx])
    },
    [fontScale, setFontScale]
  )

  return {
    themeMode,
    systemTheme,
    resolvedTheme,
    setThemeMode,
    toggleTheme,
    fontScale,
    setFontScale,
    stepFontScale,
    canDecreaseFont: fontScale !== FONT_SCALE_ORDER[0],
    canIncreaseFont: fontScale !== FONT_SCALE_ORDER[FONT_SCALE_ORDER.length - 1],
  }
}
