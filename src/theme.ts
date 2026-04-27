import { createTheme, type MantineColorsTuple } from '@mantine/core'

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

const surface: MantineColorsTuple = [
  '#f4f5f8',
  '#e6e7ec',
  '#c8cad3',
  '#a7aab8',
  '#8b8ea0',
  '#777a8d',
  '#6b6e83',
  '#42455a',
  '#2b2d3d',
  '#1a1c2a',
]

export const theme = createTheme({
  primaryColor: 'accent',
  primaryShade: 5,
  defaultRadius: 'md',
  fontFamily:
    'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  headings: {
    fontWeight: '600',
  },
  colors: {
    accent,
    surface,
  },
  components: {
    Paper: {
      defaultProps: { withBorder: false },
    },
  },
})
