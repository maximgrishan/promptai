import type { Site, TemplateKey } from '../types/models'
import { createId } from '../utils/id'

const ensurePlaceholders = (keys: TemplateKey[], existing: Record<string, string> = {}) => {
  const next: Record<string, string> = { ...existing }
  const keyMap = new Map(keys.map((key) => [key.id, key]))

  keys.forEach((key) => {
    if (!(key.id in next)) {
      next[key.id] = key.value ?? ''
    }
  })

  Object.keys(next).forEach((id) => {
    if (!keyMap.has(id)) {
      delete next[id]
    }
  })

  return next
}

const syncReservedFields = (site: Site, placeholders: Record<string, string>) => {
  const next = { ...placeholders }
  next.domain = site.domain ?? next.domain ?? ''
  next.sphere = site.sphere ?? next.sphere ?? ''
  return next
}

export const SiteManager = {
  createSite(keys: TemplateKey[], override: Partial<Site> = {}): Site {
    const basePlaceholders = ensurePlaceholders(keys, override.placeholders)
    const site: Site = {
      id: override.id ?? createId('site'),
      name: override.name ?? 'Новый сайт',
      domain: override.domain ?? '',
      sphere: override.sphere ?? '',
      placeholders: basePlaceholders,
      promptOverrides: override.promptOverrides,
    }

    site.placeholders = syncReservedFields(site, site.placeholders)
    return site
  },

  duplicateSite(source: Site, keys: TemplateKey[]): Site {
    return this.createSite(keys, {
      name: `${source.name} (копия)`,
      domain: source.domain,
      sphere: source.sphere,
      placeholders: { ...source.placeholders },
      promptOverrides: source.promptOverrides,
    })
  },

  syncSiteWithKeys(site: Site, keys: TemplateKey[]): Site {
    const placeholders = ensurePlaceholders(keys, site.placeholders)
    return {
      ...site,
      placeholders: syncReservedFields(site, placeholders),
    }
  },

  syncSitesWithKeys(sites: Site[], keys: TemplateKey[]): Site[] {
    return sites.map((site) => this.syncSiteWithKeys(site, keys))
  },

  mapKeysForSite(site: Site, keys: TemplateKey[]): TemplateKey[] {
    return keys.map((key) => ({
      ...key,
      value: site.placeholders[key.id] ?? key.value ?? '',
    }))
  },

  buildKeyMap(keys: TemplateKey[], placeholders: Record<string, string>): Record<string, string> {
    const keyMap: Record<string, string> = {}
    
    keys.forEach(key => {
      keyMap[key.id] = placeholders[key.id] || ''
    })
    
    return keyMap
  },
}
