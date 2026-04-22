import type { ImportPayload, PromptTemplate, Site, TemplateKey } from '../types/models'

const PROMPTS_STORAGE_KEY = 'prompt_manager.prompts'
const KEYS_STORAGE_KEY = 'prompt_manager.keys'
const SITES_STORAGE_KEY = 'prompt_manager.sites'
const BASE_PATH = (typeof import.meta !== 'undefined' ? import.meta.env.BASE_URL : '/') ?? '/'
const LS = typeof window !== 'undefined' ? window.localStorage : undefined

const cacheBuster = () => {
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
  return `?t=${Math.floor(now)}`
}

const readLocal = <T>(key: string): T | null => {
  if (!LS) return null
  try {
    const raw = LS.getItem(key)
    return raw ? (JSON.parse(raw) as T) : null
  } catch (error) {
    console.warn(`StorageService: failed to parse value for ${key}`, error)
    return null
  }
}

const writeLocal = (key: string, value: unknown) => {
  if (!LS) return
  try {
    LS.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.warn(`StorageService: failed to persist value for ${key}`, error)
  }
}

const fetchJson = async <T>(path: string): Promise<T> => {
  const url = `${BASE_PATH.replace(/\/$/, '')}/${path.replace(/^\//, '')}${cacheBuster()}`
  const response = await fetch(url)

  if (!response.ok) {
    throw new Error(`Failed to load ${path}`)
  }

  return response.json() as Promise<T>
}

const clone = <T>(value: T): T => structuredClone(value)

export const StorageService = {
  async loadPrompts(): Promise<PromptTemplate[]> {
    const cached = readLocal<PromptTemplate[]>(PROMPTS_STORAGE_KEY)
    if (cached) return cached

    const fallback = await fetchJson<PromptTemplate[]>('/prompts.json')
    writeLocal(PROMPTS_STORAGE_KEY, fallback)
    return fallback
  },

  async loadKeys(): Promise<TemplateKey[]> {
    const cached = readLocal<TemplateKey[]>(KEYS_STORAGE_KEY)
    if (cached) return cached

    const fallback = await fetchJson<TemplateKey[]>('/keys.json')
    writeLocal(KEYS_STORAGE_KEY, fallback)
    return fallback
  },

  async loadInitialData(): Promise<ImportPayload> {
    const [prompts, keys, sites] = await Promise.all([this.loadPrompts(), this.loadKeys(), this.loadSites()])
    return { prompts, keys, sites }
  },

  savePrompts(prompts: PromptTemplate[]) {
    const plainPrompts = prompts.map((prompt) => ({
      id: prompt.id,
      title: prompt.title,
      category: prompt.category,
      content: prompt.content,
      notes: prompt.notes ?? '',
    }))
    writeLocal(PROMPTS_STORAGE_KEY, plainPrompts)
  },

  saveKeys(keys: TemplateKey[]) {
    writeLocal(KEYS_STORAGE_KEY, keys)
  },

  async loadSites(): Promise<Site[]> {
    const cached = readLocal<Site[]>(SITES_STORAGE_KEY)
    if (cached) return cached

    try {
      const fallback = await fetchJson<Site[]>('/sites.json')
      writeLocal(SITES_STORAGE_KEY, fallback)
      return fallback
    } catch (error) {
      console.warn('StorageService: failed to load sites, falling back to empty list', error)
      return []
    }
  },

  saveSites(sites: Site[]) {
    writeLocal(SITES_STORAGE_KEY, sites)
  },

  async importFromFile(file: File): Promise<ImportPayload> {
    const text = await file.text()
    const payload = JSON.parse(text) as ImportPayload
    this.validatePayload(payload)
    this.savePrompts(payload.prompts)
    this.saveKeys(payload.keys)
    this.saveSites(payload.sites ?? [])
    return payload
  },

  exportSnapshot(payload: ImportPayload): string {
    return JSON.stringify(payload, null, 2)
  },

  validatePayload(payload: ImportPayload) {
    if (!Array.isArray(payload.prompts) || !Array.isArray(payload.keys)) {
      throw new Error('Invalid import structure')
    }
    if (payload.sites && !Array.isArray(payload.sites)) {
      throw new Error('Invalid sites structure')
    }
  },

  getSnapshot(prompts: PromptTemplate[], keys: TemplateKey[], sites: Site[]): ImportPayload {
    return clone({ prompts, keys, sites })
  },
}
