import { useEffect } from 'react'

interface HotkeyConfig {
  combo: string
  handler: (event: KeyboardEvent) => void
  preventDefault?: boolean
}

const normalizeCombo = (combo: string) => combo.toLowerCase().replace(/\s+/g, '')

const matchesCombo = (event: KeyboardEvent, combo: string) => {
  const normalized = normalizeCombo(combo)
  const parts = normalized.split('+')
  const pressed = [] as string[]

  if (event.ctrlKey || event.metaKey) pressed.push('mod')
  if (event.shiftKey) pressed.push('shift')
  if (event.altKey) pressed.push('alt')
  pressed.push(event.key.toLowerCase())

  return parts.every((part) => pressed.includes(part))
}

export function useHotkeys(configs: HotkeyConfig[]) {
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      configs.forEach((config) => {
        if (matchesCombo(event, config.combo)) {
          if (config.preventDefault !== false) {
            event.preventDefault()
          }
          config.handler(event)
        }
      })
    }

    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [configs])
}
