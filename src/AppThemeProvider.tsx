import { MantineProvider } from '@mantine/core'
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { darkTheme, lightTheme } from './theme'

const STORAGE_KEY = 'proaiprompt-color-scheme'

type Scheme = 'light' | 'dark'

type ColorSchemeContextValue = {
  scheme: Scheme
  toggle: () => void
}

const ColorSchemeContext = createContext<ColorSchemeContextValue | null>(null)

function readStoredScheme(): Scheme {
  try {
    const value = localStorage.getItem(STORAGE_KEY)
    if (value === 'dark' || value === 'light') return value
  } catch {
    /* ignore */
  }
  return 'light'
}

export function useAppColorScheme() {
  const ctx = useContext(ColorSchemeContext)
  if (!ctx) throw new Error('useAppColorScheme must be used within AppThemeProvider')
  return ctx
}

export function AppThemeProvider({ children }: { children: ReactNode }) {
  const [scheme, setScheme] = useState<Scheme>(readStoredScheme)

  useEffect(() => {
    document.documentElement.setAttribute('data-mantine-color-scheme', scheme)
    try {
      localStorage.setItem(STORAGE_KEY, scheme)
    } catch {
      /* ignore */
    }
  }, [scheme])

  const value = useMemo(
    () => ({
      scheme,
      toggle: () => setScheme((current) => (current === 'dark' ? 'light' : 'dark')),
    }),
    [scheme],
  )

  return (
    <ColorSchemeContext.Provider value={value}>
      <MantineProvider theme={scheme === 'dark' ? darkTheme : lightTheme} forceColorScheme={scheme}>
        {children}
      </MantineProvider>
    </ColorSchemeContext.Provider>
  )
}
