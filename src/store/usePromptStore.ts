import { create } from 'zustand'

import { StorageService } from '../services/storage'
import { SupabaseStorageService } from '../services/supabaseStorage'
import { KeyManager } from '../modules/KeyManager'
import { PromptManager } from '../modules/PromptManager'
import { SiteManager } from '../modules/SiteManager'
import type {
  ImportPayload,
  PromptTemplate,
  Site,
  StoreStatus,
  TemplateKey,
} from '../types/models'

const HISTORY_LIMIT = 50

type HistoryEntry = {
  prompts: PromptTemplate[]
  keys: TemplateKey[]
  sites: Site[]
}

const isSkippableValue = (value: unknown): boolean => {
  if (value === null) return false
  if (typeof value === 'function') return true
  if (typeof Event !== 'undefined' && value instanceof Event) return true
  if (typeof Node !== 'undefined' && value instanceof Node) return true

  if (typeof Window !== 'undefined' && value instanceof Window) return true

  if (
    typeof value === 'object' &&
    value !== null &&
    'window' in (value as Record<string, unknown>) &&
    (value as { window?: unknown }).window === value
  ) {
    return true
  }

  return false
}

const jsonClone = <T>(value: T): T =>
  JSON.parse(
    JSON.stringify(value, (_key, currentValue) => (isSkippableValue(currentValue) ? undefined : currentValue)),
  ) as T

const clone = <T>(value: T): T => {
  try {
    return structuredClone(value)
  } catch (error) {
    if (error instanceof DOMException && error.name === 'DataCloneError') {
      return jsonClone(value)
    }
    throw error
  }
}

const snapshot = (prompts: PromptTemplate[], keys: TemplateKey[], sites: Site[]): HistoryEntry => ({
  prompts: clone(prompts),
  keys: clone(keys),
  sites: clone(sites),
})

const moveItem = <T>(items: T[], fromIndex: number, toIndex: number): T[] => {
  const next = [...items]
  const [item] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, item)
  return next
}

const buildInitialSites = (sites: Site[] | undefined, keys: TemplateKey[]): Site[] => {
  const base = sites && sites.length > 0 ? sites : []
  return SiteManager.syncSitesWithKeys(base, keys)
}

const resolveSelectedSiteId = (sites: Site[], preferredId: string | null): string | null => {
  if (!sites.length) return null
  if (preferredId && sites.some((site) => site.id === preferredId)) {
    return preferredId
  }
  return sites[0].id
}

interface PromptStoreState {
  prompts: PromptTemplate[]
  keys: TemplateKey[]
  sites: Site[]
  selectedPromptId: string | null
  selectedSiteId: string | null
  status: StoreStatus
  error?: string
  canUndo: boolean
  canRedo: boolean
  init: () => Promise<void>
  selectPrompt: (id: string) => void
  addPrompt: (override?: Partial<PromptTemplate>) => void
  updatePrompt: (id: string, patch: Partial<PromptTemplate>) => void
  duplicatePrompt: (id: string) => void
  deletePrompt: (id: string) => void
  reorderPrompts: (sourceId: string, targetId: string) => void
  addKey: (key?: Partial<TemplateKey>) => void
  updateKey: (id: string, value: string) => void
  updateKeyMeta: (id: string, patch: Partial<TemplateKey>) => void
  deleteKey: (id: string) => void
  importData: (payload: ImportPayload) => void
  exportData: () => ImportPayload
  undo: () => void
  redo: () => void
  selectSite: (id: string) => void
  addSite: (override?: Partial<Site>) => void
  updateSiteMeta: (id: string, patch: Partial<Pick<Site, 'name' | 'domain' | 'sphere'>>) => void
  updateSitePlaceholder: (siteId: string, placeholderId: string, value: string) => void
  deleteSite: (id: string) => void
  duplicateSite: (id: string) => void
  updateSite: (id: string, patch: Partial<Site>) => void
  reorderSites: (sourceId: string, targetId: string) => void
}

interface PromptStoreInternal extends PromptStoreState {
  undoStack: HistoryEntry[]
  redoStack: HistoryEntry[]
}

const persistData = (prompts: PromptTemplate[], keys: TemplateKey[], sites: Site[]) => {
  void SupabaseStorageService.savePrompts(prompts)
  void SupabaseStorageService.saveKeys(keys)
  void SupabaseStorageService.saveSites(sites)
}

const pushHistory = (state: PromptStoreInternal): HistoryEntry[] => {
  const entry = snapshot(state.prompts, state.keys, state.sites)
  const next = [...state.undoStack, entry]
  if (next.length > HISTORY_LIMIT) next.shift()
  return next
}

export const usePromptStore = create<PromptStoreInternal>((set, get) => ({
  prompts: [],
  keys: [],
  sites: [],
  selectedPromptId: null,
  selectedSiteId: null,
  status: 'idle',
  error: undefined,
  undoStack: [],
  redoStack: [],
  canUndo: false,
  canRedo: false,

  init: async () => {
    set({ status: 'loading', error: undefined })
    try {
      const { prompts, keys, sites: storedSites } = await SupabaseStorageService.loadInitialData()
      const normalizedSites = buildInitialSites(storedSites, keys)
      persistData(prompts, keys, normalizedSites)
      set({
        prompts,
        keys,
        sites: normalizedSites,
        selectedPromptId: prompts[0]?.id ?? null,
        selectedSiteId: resolveSelectedSiteId(normalizedSites, null),
        status: 'ready',
        undoStack: [],
        redoStack: [],
        canUndo: false,
        canRedo: false,
      })
    } catch (error) {
      set({ status: 'error', error: (error as Error).message })
    }
  },

  selectPrompt: (id) => set({ selectedPromptId: id }),

  selectSite: (id) =>
    set((state) => ({
      selectedSiteId: state.sites.some((site) => site.id === id) ? id : state.selectedSiteId,
    })),

  addPrompt: (override) =>
    set((state) => {
      const newPrompt = PromptManager.createPrompt(override)
      const prompts = [...state.prompts, newPrompt]
      persistData(prompts, state.keys, state.sites)
      return {
        ...state,
        prompts,
        selectedPromptId: newPrompt.id,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  addSite: (override) =>
    set((state) => {
      const site = SiteManager.createSite(state.keys, override)
      const sites = [site, ...state.sites]
      persistData(state.prompts, state.keys, sites)
      return {
        ...state,
        sites,
        selectedSiteId: site.id,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  updateSiteMeta: (id, patch) =>
    set((state) => {
      const sites = state.sites.map((site) => {
        if (site.id !== id) return site
        const nextSite = SiteManager.syncSiteWithKeys(
          {
            ...site,
            ...patch,
          },
          state.keys,
        )
        return nextSite
      })
      if (sites === state.sites) return state
      persistData(state.prompts, state.keys, sites)
      return {
        ...state,
        sites,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  updateSitePlaceholder: (siteId, placeholderId, value) =>
    set((state) => {
      const sites = state.sites.map((site) => {
        if (site.id !== siteId) return site
        const placeholders = { ...site.placeholders, [placeholderId]: value }
        const updatedSite: Site = {
          ...site,
          placeholders,
          ...(placeholderId === 'domain' ? { domain: value } : {}),
          ...(placeholderId === 'sphere' ? { sphere: value } : {}),
        }
        return SiteManager.syncSiteWithKeys(updatedSite, state.keys)
      })
      if (sites === state.sites) return state
      persistData(state.prompts, state.keys, sites)
      return {
        ...state,
        sites,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  deleteSite: (id) =>
    set((state) => {
      const sites = state.sites.filter((site) => site.id !== id)
      const selectedSiteId =
        state.selectedSiteId === id ? resolveSelectedSiteId(sites, null) : state.selectedSiteId
      persistData(state.prompts, state.keys, sites)
      return {
        ...state,
        sites,
        selectedSiteId,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  duplicateSite: (id) =>
    set((state) => {
      const target = state.sites.find((site) => site.id === id)
      if (!target) return state
      const duplicate = SiteManager.duplicateSite(target, state.keys)
      const sites = [duplicate, ...state.sites]
      persistData(state.prompts, state.keys, sites)
      return {
        ...state,
        sites,
        selectedSiteId: duplicate.id,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  updatePrompt: (id, patch) =>
    set((state) => {
      const prompts = state.prompts.map((prompt) =>
        prompt.id === id ? { ...prompt, ...patch } : prompt,
      )
      persistData(prompts, state.keys, state.sites)
      return {
        ...state,
        prompts,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  duplicatePrompt: (id) => {
    const source = get().prompts.find((prompt) => prompt.id === id)
    if (!source) return
    const clonePrompt = PromptManager.duplicatePrompt(source)
    set((state) => {
      const prompts = [...state.prompts, clonePrompt]
      persistData(prompts, state.keys, state.sites)
      return {
        ...state,
        prompts,
        selectedPromptId: clonePrompt.id,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    })
  },

  deletePrompt: (id) =>
    set((state) => {
      if (state.prompts.length <= 1) return state
      const prompts = state.prompts.filter((prompt) => prompt.id !== id)
      const selectedPromptId =
        state.selectedPromptId === id ? prompts[0]?.id ?? null : state.selectedPromptId
      persistData(prompts, state.keys, state.sites)
      return {
        ...state,
        prompts,
        selectedPromptId,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  reorderPrompts: (sourceId, targetId) =>
    set((state) => {
      if (sourceId === targetId) return state
      const fromIndex = state.prompts.findIndex((prompt) => prompt.id === sourceId)
      const toIndex = state.prompts.findIndex((prompt) => prompt.id === targetId)
      if (fromIndex === -1 || toIndex === -1) return state
      const prompts = moveItem(state.prompts, fromIndex, toIndex)
      persistData(prompts, state.keys, state.sites)
      return {
        ...state,
        prompts,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  reorderSites: (sourceId, targetId) =>
    set((state) => {
      if (sourceId === targetId) return state
      const fromIndex = state.sites.findIndex((site) => site.id === sourceId)
      const toIndex = state.sites.findIndex((site) => site.id === targetId)
      if (fromIndex === -1 || toIndex === -1) return state
      const sites = moveItem(state.sites, fromIndex, toIndex)
      persistData(state.prompts, state.keys, sites)
      return {
        ...state,
        sites,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  addKey: (override) =>
    set((state) => {
      const key = KeyManager.createKey(override)
      const keys = [...state.keys, key]
      const sites = SiteManager.syncSitesWithKeys(state.sites, keys)
      persistData(state.prompts, keys, sites)
      return {
        ...state,
        keys,
        sites,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  updateKey: (id, value) =>
    set((state) => {
      const keys = state.keys.map((key) => (key.id === id ? { ...key, value } : key))
      const sites = SiteManager.syncSitesWithKeys(state.sites, keys)
      persistData(state.prompts, keys, sites)
      return {
        ...state,
        keys,
        sites,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  updateKeyMeta: (id, patch) =>
    set((state) => {
      const keys = state.keys.map((key) => (key.id === id ? { ...key, ...patch } : key))
      const sites = SiteManager.syncSitesWithKeys(state.sites, keys)
      persistData(state.prompts, keys, sites)
      return {
        ...state,
        keys,
        sites,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  deleteKey: (id) =>
    set((state) => {
      if (state.keys.length <= 1) return state
      const keys = state.keys.filter((key) => key.id !== id)
      const sites = SiteManager.syncSitesWithKeys(state.sites, keys)
      persistData(state.prompts, keys, sites)
      return {
        ...state,
        keys,
        sites,
        undoStack: pushHistory(state),
        redoStack: [],
        canUndo: true,
        canRedo: false,
      }
    }),

  importData: (payload) =>
    set(() => {
      const sites = buildInitialSites(payload.sites, payload.keys)
      persistData(payload.prompts, payload.keys, sites)
      return {
        prompts: payload.prompts,
        keys: payload.keys,
        sites,
        selectedPromptId: payload.prompts[0]?.id ?? null,
        selectedSiteId: resolveSelectedSiteId(sites, null),
        undoStack: [],
        redoStack: [],
        canUndo: false,
        canRedo: false,
        status: 'ready',
      }
    }),

  exportData: () => {
    const state = get()
    return StorageService.getSnapshot(state.prompts, state.keys, state.sites)
  },

  undo: () =>
    set((state) => {
      if (!state.undoStack.length) return state
      const prev = state.undoStack[state.undoStack.length - 1]
      const undoStack = state.undoStack.slice(0, -1)
      const redoStack = [...state.redoStack, snapshot(state.prompts, state.keys, state.sites)]
      persistData(prev.prompts, prev.keys, prev.sites)
      return {
        ...state,
        prompts: prev.prompts,
        keys: prev.keys,
        sites: prev.sites,
        undoStack,
        redoStack,
        canUndo: undoStack.length > 0,
        canRedo: true,
      }
    }),

  redo: () =>
    set((state) => {
      if (!state.redoStack.length) return state
      const next = state.redoStack[state.redoStack.length - 1]
      const redoStack = state.redoStack.slice(0, -1)
      const undoStack = [...state.undoStack, snapshot(state.prompts, state.keys, state.sites)]
      persistData(next.prompts, next.keys, next.sites)
      return {
        ...state,
        prompts: next.prompts,
        keys: next.keys,
        sites: next.sites,
        undoStack,
        redoStack,
        canUndo: true,
        canRedo: redoStack.length > 0,
      }
    }),

  updateSite: (id: string, patch: Partial<Site>) => {
    const state = get()
    const siteIndex = state.sites.findIndex((site) => site.id === id)
    if (siteIndex === -1) return state

    const updatedSite = {
      ...state.sites[siteIndex],
      ...patch,
      placeholders: {
        ...state.sites[siteIndex].placeholders,
        ...(patch.placeholders || {}),
      },
    }

    const newState = {
      ...state,
      sites: [
        ...state.sites.slice(0, siteIndex),
        updatedSite,
        ...state.sites.slice(siteIndex + 1),
      ],
      undoStack: pushHistory(state),
      canUndo: true,
      canRedo: false,
    }

    persistData(state.prompts, state.keys, newState.sites)
    return newState
  },
}))
