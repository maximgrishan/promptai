import type { ImportPayload, PromptTemplate, Site, TemplateKey } from '../types/models'
import { supabase } from '../lib/supabaseClient'

export const SupabaseStorageService = {
  async loadPrompts(): Promise<PromptTemplate[]> {
    const { data, error } = await supabase.from('prompts').select('*').order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []).map((row: any) => ({
      id: row.id,
      title: row.title,
      category: row.category,
      content: row.content,
      notes: row.notes ?? '',
    }))
  },

  async loadKeys(): Promise<TemplateKey[]> {
    const { data, error } = await supabase.from('keys').select('*')
    if (error) throw error
    return (data ?? []).map((row: any) => ({
      id: row.id,
      label: row.label,
      type: row.type,
      value: row.value ?? '',
      options: row.options ?? [],
    }))
  },

  async loadSites(): Promise<Site[]> {
    const { data, error } = await supabase.from('sites').select('*')
    if (error) throw error
    return (data ?? []).map((row: any) => ({
      id: row.id,
      name: row.name,
      domain: row.domain ?? '',
      sphere: row.sphere ?? '',
      placeholders: row.placeholders ?? {},
      promptOverrides: row.prompt_overrides ?? {},
    }))
  },

  async loadInitialData(): Promise<ImportPayload> {
    const [prompts, keys, sites] = await Promise.all([
      this.loadPrompts(),
      this.loadKeys(),
      this.loadSites(),
    ])
    return { prompts, keys, sites }
  },

  async savePrompts(prompts: PromptTemplate[]): Promise<void> {
    const rows = prompts.map((p) => ({
      id: p.id,
      title: p.title,
      category: p.category,
      content: p.content,
      notes: p.notes ?? '',
    }))
    const { error } = await supabase.from('prompts').upsert(rows, { onConflict: 'id' })
    if (error) throw error
  },

  async saveKeys(keys: TemplateKey[]): Promise<void> {
    const rows = keys.map((k) => ({
      id: k.id,
      label: k.label,
      type: k.type,
      value: k.value,
      options: k.options ?? [],
    }))
    const { error } = await supabase.from('keys').upsert(rows, { onConflict: 'id' })
    if (error) throw error
  },

  async saveSites(sites: Site[]): Promise<void> {
    const rows = sites.map((s) => ({
      id: s.id,
      name: s.name,
      domain: s.domain,
      sphere: s.sphere,
      placeholders: s.placeholders,
      prompt_overrides: s.promptOverrides ?? {},
    }))

    // Синхронизируем таблицу sites с текущим состоянием:
    // 1) находим существующие id в БД
    // 2) удаляем те, которых больше нет в стейте
    const { data: existingRows, error: loadError } = await supabase.from('sites').select('id')
    if (loadError) throw loadError

    const currentIds = new Set(rows.map((r) => r.id))
    const idsToDelete = (existingRows ?? [])
      .map((row: any) => row.id as string)
      .filter((id) => !currentIds.has(id))

    if (idsToDelete.length > 0) {
      const { error: deleteError } = await supabase.from('sites').delete().in('id', idsToDelete)
      if (deleteError) throw deleteError
    }

    const { error } = await supabase.from('sites').upsert(rows, { onConflict: 'id' })
    if (error) throw error
  },
}
