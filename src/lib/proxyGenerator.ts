import { generatePassword } from './passwordGenerator'
import type { Country, ProxyGeneratorSettings } from '../types/domain'

export function resolveCountryCode(
  data: Record<string, string>,
  countries: Country[],
): string {
  const direct = String(data.COUNTRY_CODE ?? '').trim()
  if (direct) return direct.toLowerCase()
  for (const [key, value] of Object.entries(data)) {
    if (key.endsWith('_CODE') && value.trim()) return value.trim().toLowerCase()
  }
  const countryName = String(data.COUNTRY ?? '').trim()
  const match = countries.find((c) => c.name === countryName)
  return String(match?.countryCode ?? '').trim().toLowerCase()
}

export function generateProxy(
  settings: ProxyGeneratorSettings,
  countryCode: string,
): string {
  const session = generatePassword(settings)
  return settings.template
    .replaceAll('{COUNTRY}', countryCode)
    .replaceAll('{SESSION}', session)
    .replaceAll('**COUNTRY**', countryCode)
    .replaceAll('**SESSION**', session)
}
