import type { LoginGeneratorSettings, LoginGeneratorTemplate } from '../types/domain'
import { defaultLoginGeneratorSettings } from '../types/domain'

const CYR_MAP: Record<string, string> = {
  а: 'a',
  б: 'b',
  в: 'v',
  г: 'g',
  д: 'd',
  е: 'e',
  ё: 'e',
  ж: 'zh',
  з: 'z',
  и: 'i',
  й: 'y',
  к: 'k',
  л: 'l',
  м: 'm',
  н: 'n',
  о: 'o',
  п: 'p',
  р: 'r',
  с: 's',
  т: 't',
  у: 'u',
  ф: 'f',
  х: 'h',
  ц: 'ts',
  ч: 'ch',
  ш: 'sh',
  щ: 'sch',
  ъ: '',
  ы: 'y',
  ь: '',
  э: 'e',
  ю: 'yu',
  я: 'ya',
}

const TOKEN_RE = /\{([A-Z][A-Z0-9_]*)(?:\|([a-z]+))?(?::(-?\d+))?\}/g

export function transliterateLoginPart(value: string): string {
  let out = ''
  for (const ch of value.normalize('NFC')) {
    const lower = ch.toLowerCase()
    if (CYR_MAP[lower] !== undefined) {
      out += CYR_MAP[lower]
      continue
    }
    if (/[a-z0-9]/.test(lower)) {
      out += lower
    }
  }
  return out
}

function extractYear(value: string): string {
  const four = value.match(/(?:^|\D)(\d{4})(?:\D|$)/)
  if (four) return four[1]
  const two = value.match(/(?:^|\D)(\d{2})(?:\D|$)/)
  return two?.[1] ?? ''
}

function slicePart(value: string, slice?: string): string {
  if (!slice) return value
  const n = Number(slice)
  if (!Number.isFinite(n) || n === 0) return value
  if (n > 0) return value.slice(0, n)
  return value.slice(n)
}

function lookupRaw(data: Record<string, string>, key: string): string {
  const direct = String(data[key] ?? '').trim()
  if (direct) return direct
  const aliases: Record<string, string[]> = {
    FIRST_NAME: ['FIRST', 'NAME', 'FIRSTNAME'],
    LAST_NAME: ['LAST', 'SURNAME', 'LASTNAME'],
    YEAR: ['BIRTH_YEAR', 'BIRTHDATE', 'DOB', 'DATE_OF_BIRTH'],
  }
  for (const alt of aliases[key] ?? []) {
    const v = String(data[alt] ?? '').trim()
    if (v) return v
  }
  return ''
}

function resolveToken(
  data: Record<string, string>,
  key: string,
  modifier?: string,
  slice?: string,
): { value: string; missing: boolean } {
  const raw = lookupRaw(data, key)
  if (!raw) return { value: '', missing: true }
  const source = modifier === 'year' ? extractYear(raw) : raw
  if (!source) return { value: '', missing: true }
  return { value: slicePart(transliterateLoginPart(source), slice), missing: false }
}

export function generateLogin(
  pattern: string,
  data: Record<string, string>,
): { value: string; missing: string[] } {
  const missing: string[] = []
  const value = pattern.replace(TOKEN_RE, (_, key: string, modifier?: string, slice?: string) => {
    const part = resolveToken(data, key, modifier, slice)
    if (part.missing && !missing.includes(key)) missing.push(key)
    return part.value
  })
  return { value, missing }
}

export function pickLogin(
  templates: LoginGeneratorTemplate[],
  data: Record<string, string>,
  maxLength?: number,
  previous?: string,
): { value: string; template: LoginGeneratorTemplate; missing: string[] } | null {
  const usable = templates.filter((t) => t.pattern.trim())
  if (usable.length === 0) return null
  const results = usable.map((template) => {
    const generated = generateLogin(template.pattern, data)
    return { template, ...generated }
  })
  const fitting = results.filter((r) => {
    if (!r.value) return false
    if (maxLength && r.value.length > maxLength) return false
    return true
  })
  const pool = fitting.length > 0 ? fitting : results.filter((r) => r.value)
  if (pool.length === 0) {
    const first = results[0]
    return first ? { value: first.value, template: first.template, missing: first.missing } : null
  }
  const prevIdx = pool.findIndex((r) => r.value === previous)
  const next = pool[(prevIdx + 1) % pool.length]
  return { value: next.value, template: next.template, missing: next.missing }
}

export function normalizeLoginGeneratorSettings(value: unknown): LoginGeneratorSettings {
  const fallback = defaultLoginGeneratorSettings()
  if (!value || typeof value !== 'object' || Array.isArray(value)) return fallback
  const raw = (value as { templates?: unknown }).templates
  if (!Array.isArray(raw) || raw.length === 0) return fallback
  const templates = raw
    .map((item, i) => {
      if (!item || typeof item !== 'object') return null
      const row = item as Record<string, unknown>
      const pattern = String(row.pattern ?? '').trim()
      if (!pattern) return null
      return {
        id: String(row.id ?? `login-tpl-${i}`),
        name: String(row.name ?? '').trim() || `Template ${i + 1}`,
        pattern,
      } satisfies LoginGeneratorTemplate
    })
    .filter((t): t is LoginGeneratorTemplate => t != null)
  return templates.length > 0 ? { templates } : fallback
}
