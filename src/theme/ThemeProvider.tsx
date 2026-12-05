import {
  createContext,
  use,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  CUSTOM,
  browserStorage,
  clearAppearance,
  forcedDarkState,
  loadState,
  refreshCache,
  resetState,
  saveState,
  tokensFor,
  type AppearanceState,
  type Mode,
} from './appearance'

export type Theme = Mode

interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
  /** The chosen background, accent, and mode. */
  appearance: AppearanceState
  /** Short messages about colors that were adjusted automatically. */
  warnings: string[]
  setBackground: (choice: string) => void
  setCustomBackground: (hex: string) => void
  setAccent: (choice: string) => void
  setCustomAccent: (hex: string) => void
  resetAppearance: () => void
  /**
   * Paint the page dark (espresso) until the returned release runs, without
   * saving anything. For a screen that only works dark, like the Stacks map.
   */
  forceDark: () => () => void
  /** True while some screen holds `forceDark`. */
  forcedDark: boolean
  /**
   * Ends the hold the pre-paint script starts when it painted /stacks dark
   * (index.html, `data-paint="map"`). The page that owns the override calls
   * it once it has taken over; App calls it on every other route.
   */
  releasePrePaint: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

/** Writes the derived variables onto <html>. No Firestore, only the document. */
function applyToDocument(state: AppearanceState): string[] {
  const { tokens, warnings, dark } = tokensFor(state)
  const root = document.documentElement
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'
  for (const [name, value] of Object.entries(tokens)) root.style.setProperty(name, value)
  return warnings
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [appearance, setAppearance] = useState<AppearanceState>(() => loadState(browserStorage()))
  const warnings = useMemo(() => tokensFor(appearance).warnings, [appearance])
  // How many screens currently ask for the dark override. A count, so two
  // holders (or StrictMode's double effects) never release each other.
  const [forced, setForced] = useState(0)
  // The pre-paint script already painted the map's colors: keep them until
  // the Stacks page takes over, so React's first commit does not flash the
  // saved theme in between.
  const [held, setHeld] = useState(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.dataset.paint === 'map',
  )
  const dark = forced > 0 || held

  // Layout effect: the colors change in the same frame as the screen that
  // asked for them, so entering or leaving the map never flashes.
  useLayoutEffect(() => {
    applyToDocument(dark ? forcedDarkState(appearance) : appearance)
  }, [appearance, dark])

  useEffect(() => {
    // A saved pre-paint cache may hold colors from before a preset changed.
    // Always the real choice, never the override.
    refreshCache(browserStorage(), appearance)
  }, [appearance])

  const forceDark = useCallback(() => {
    setForced((count) => count + 1)
    let released = false
    return () => {
      if (released) return
      released = true
      setForced((count) => count - 1)
    }
  }, [])

  const releasePrePaint = useCallback(() => {
    delete document.documentElement.dataset.paint
    setHeld(false)
  }, [])

  const update = useCallback((next: AppearanceState) => {
    setAppearance(next)
    saveState(browserStorage(), next)
  }, [])

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme: appearance.mode,
      setTheme: (mode) => update({ ...appearance, mode }),
      toggleTheme: () => update({ ...appearance, mode: appearance.mode === 'dark' ? 'light' : 'dark' }),
      appearance,
      warnings,
      setBackground: (choice) =>
        update({ ...appearance, bg: { ...appearance.bg, [appearance.mode]: choice } }),
      setCustomBackground: (hex) =>
        update({
          ...appearance,
          bg: { ...appearance.bg, [appearance.mode]: CUSTOM },
          customBg: { ...appearance.customBg, [appearance.mode]: hex },
        }),
      setAccent: (choice) => update({ ...appearance, accent: choice }),
      setCustomAccent: (hex) => update({ ...appearance, accent: CUSTOM, customAccent: hex }),
      resetAppearance: () => {
        clearAppearance(browserStorage())
        setAppearance(resetState())
      },
      forceDark,
      forcedDark: dark,
      releasePrePaint,
    }),
    [appearance, warnings, update, forceDark, dark, releasePrePaint],
  )

  return <ThemeContext value={value}>{children}</ThemeContext>
}

export function useTheme(): ThemeContextValue {
  const context = use(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside <ThemeProvider>')
  return context
}

/**
 * Holds the dark override while `active` is true and the calling component is
 * mounted. Nothing is saved: the user's choice comes back on release.
 */
export function useForcedDark(
  active: boolean,
  { takeOver = false }: { takeOver?: boolean } = {},
) {
  const { forceDark, releasePrePaint } = useTheme()
  useLayoutEffect(() => {
    // Both state changes land in one render, so the colors never blink.
    const release = active ? forceDark() : undefined
    if (takeOver) releasePrePaint()
    return release
  }, [active, takeOver, forceDark, releasePrePaint])
}
