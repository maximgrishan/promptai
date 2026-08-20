import { createTheme, type MantineColorsTuple } from '@mantine/core'

const ink: MantineColorsTuple = [
  '#f8f9fa',
  '#e9ecef',
  '#dee2e6',
  '#ced4da',
  '#adb5bd',
  '#6c757d',
  '#495057',
  '#343a40',
  '#2b3035',
  '#343a40',
]

const originalDark: MantineColorsTuple = [
  '#e8e9f0',
  '#a0a3b8',
  '#6b6e83',
  '#4a4d6a',
  '#383b54',
  '#262838',
  '#232538',
  '#1a1c2a',
  '#14151f',
  '#0c0d14',
]

const accent: MantineColorsTuple = [
  '#f5f1ff',
  '#e3dbff',
  '#c4b3ff',
  '#a589ff',
  '#8b67ff',
  '#7a52ff',
  '#7148ff',
  '#5f3ae0',
  '#5430c8',
  '#4624af',
]

const inputSurface = {
  backgroundColor: 'var(--bg-input)',
  borderColor: 'var(--border-subtle)',
  color: 'var(--text-primary)',
  fontSize: 13,
  lineHeight: 1.4,
}

const shared = {
  defaultRadius: 'md' as const,
  fontFamily:
    'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  headings: {
    fontWeight: '600',
    fontFamily:
      'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  },
  components: {
    Paper: {
      defaultProps: { withBorder: false },
    },
    Button: {
      defaultProps: { size: 'sm' },
    },
    TextInput: {
      defaultProps: { size: 'sm' },
      styles: { input: inputSurface },
    },
    Select: {
      defaultProps: { size: 'sm' },
      styles: { input: inputSurface },
    },
    Textarea: {
      defaultProps: { size: 'sm' },
      styles: { input: { ...inputSurface, fontSize: 13, lineHeight: 1.55 } },
    },
    PasswordInput: {
      defaultProps: { size: 'sm' },
      styles: {
        input: inputSurface,
        innerInput: { color: 'var(--text-primary)', fontSize: 13, lineHeight: 1.4 },
      },
    },
    Input: {
      styles: { input: inputSurface },
    },
  },
}

export const lightTheme = createTheme({
  ...shared,
  primaryColor: 'ink',
  primaryShade: 7,
  colors: {
    ink,
    accent,
  },
})

export const darkTheme = createTheme({
  ...shared,
  primaryColor: 'accent',
  primaryShade: 5,
  colors: {
    ink,
    accent,
    dark: originalDark,
  },
})
