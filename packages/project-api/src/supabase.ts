import { createClient } from '@supabase/supabase-js'
import {
  parseHuggingFaceModels,
  parseReplicateModelHint,
  type HuggingFaceModelEntry,
} from './aiConfig.js'
import { getRuntimeConfig } from './config.js'
import ws from 'ws'

export function hasSupabaseConfig(): boolean {
  const { supabaseUrl, supabaseServiceKey } = getRuntimeConfig()
  return Boolean(supabaseUrl && supabaseServiceKey)
}

export function getSupabase() {
  const { supabaseUrl, supabaseServiceKey } = getRuntimeConfig()
  if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required in .env')
  }
  return createClient(supabaseUrl, supabaseServiceKey, {
    realtime: {
      transport: ws as any,
    },
  })
}

export interface DbProject {
  id: string
  name: string
  site_type_id: string | null
  data: Record<string, string>
}

export async function fetchProject(id: string): Promise<DbProject> {
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('projects')
    .select('id, name, site_type_id, data')
    .eq('id', id)
    .single()
  if (error) throw error
  return data as DbProject
}

export async function fetchSiteTemplateId(siteTypeId: string | null): Promise<string> {
  if (!siteTypeId) return 'webcopy'
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('site_types')
    .select('site_template_id')
    .eq('id', siteTypeId)
    .maybeSingle()
  if (error) throw error
  return (data as { site_template_id?: string } | null)?.site_template_id ?? 'webcopy'
}

export async function resolveExportTemplate(
  templateId: string | null | undefined,
  siteTypeId: string | null,
): Promise<{ folder: string; rules: string }> {
  const fallbackFolder = await fetchSiteTemplateId(siteTypeId)
  const { supabaseUrl, supabaseServiceKey } = getRuntimeConfig()
  if (!supabaseUrl || !supabaseServiceKey) return { folder: fallbackFolder, rules: '' }
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('app_settings')
    .select('value')
    .eq('key', 'cursor_build_rules')
    .maybeSingle()
  if (error) throw error
  return pickExportTemplate(data?.value, templateId?.trim() || null, siteTypeId, fallbackFolder)
}

function pickExportTemplate(
  value: unknown,
  templateId: string | null,
  siteTypeId: string | null,
  fallbackFolder: string,
): { folder: string; rules: string } {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return { folder: fallbackFolder, rules: '' }
  }
  const raw = value as Record<string, unknown>
  const templates = Array.isArray(raw.templates) ? raw.templates : []
  const rules = raw.rules
  if (rules && typeof rules === 'object' && !Array.isArray(rules)) {
    const entries = templates
      .map((item) => {
        if (!item || typeof item !== 'object') return null
        const row = item as Record<string, unknown>
        const id = String(row.id ?? '').trim()
        if (!id) return null
        return {
          id,
          folder: String(row.folder ?? '').trim() || id,
          siteTypeId: String(row.siteTypeId ?? '').trim() || null,
        }
      })
      .filter((t): t is { id: string; folder: string; siteTypeId: string | null } => t != null)

    const chosen =
      entries.find((t) => t.id === templateId) ??
      (!templateId ? entries.find((t) => siteTypeId && t.siteTypeId === siteTypeId) : undefined)

    if (chosen) {
      const text = (rules as Record<string, unknown>)[chosen.id]
      if (typeof text === 'string') return { folder: chosen.folder || fallbackFolder, rules: text }
      if (text && typeof text === 'object' && !Array.isArray(text)) {
        const map = text as Record<string, unknown>
        const nested =
          (siteTypeId && typeof map[siteTypeId] === 'string' && map[siteTypeId]) ||
          (typeof map['*'] === 'string' ? map['*'] : '')
        return { folder: chosen.folder || fallbackFolder, rules: nested }
      }
      return { folder: chosen.folder || fallbackFolder, rules: '' }
    }

    if (templateId) {
      const bucket = (rules as Record<string, unknown>)[templateId]
      if (typeof bucket === 'string') return { folder: templateId, rules: bucket }
      if (bucket && typeof bucket === 'object' && !Array.isArray(bucket)) {
        const map = bucket as Record<string, unknown>
        const nested =
          (siteTypeId && typeof map[siteTypeId] === 'string' && map[siteTypeId]) ||
          (typeof map['*'] === 'string' ? map['*'] : '')
        return { folder: templateId, rules: nested }
      }
    }
  }

  if (templateId && typeof raw[templateId] === 'string') {
    return { folder: templateId, rules: raw[templateId] }
  }
  return { folder: fallbackFolder, rules: '' }
}

export async function getAiConfig(): Promise<{
  huggingfaceApiKey: string
  huggingfaceModels: HuggingFaceModelEntry[]
}> {
  let huggingfaceApiKey = ''
  let huggingfaceModels: HuggingFaceModelEntry[] = []

  const { supabaseUrl, supabaseServiceKey } = getRuntimeConfig()
  if (supabaseUrl && supabaseServiceKey) {
    const supabase = getSupabase()
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'ai_config')
      .maybeSingle()
    if (error) throw error
    const value = (data?.value ?? {}) as Record<string, unknown>
    huggingfaceApiKey = String(value.huggingfaceApiKey ?? '').trim()
    huggingfaceModels = parseHuggingFaceModels(value)
  }

  if (!huggingfaceApiKey && process.env.HUGGINGFACE_API_KEY) {
    huggingfaceApiKey = process.env.HUGGINGFACE_API_KEY.trim()
  }
  if (!huggingfaceModels.length && process.env.HUGGINGFACE_MODEL) {
    const n = Number.parseInt(process.env.HUGGINGFACE_MAX_TOKENS ?? '2048', 10)
    huggingfaceModels = [
      {
        id: 'env-default',
        label: 'Default',
        model: process.env.HUGGINGFACE_MODEL.trim(),
        maxTokens: n > 0 ? n : 2048,
      },
    ]
  }

  return { huggingfaceApiKey, huggingfaceModels }
}

export async function getReplicateModelHint(): Promise<string> {
  const { supabaseUrl, supabaseServiceKey } = getRuntimeConfig()
  if (supabaseUrl && supabaseServiceKey) {
    const supabase = getSupabase()
    const { data, error } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'ai_config')
      .maybeSingle()
    if (error) throw error
    return parseReplicateModelHint((data?.value ?? {}) as Record<string, unknown>)
  }
  return parseReplicateModelHint({})
}

export async function resolveHuggingFaceModel(modelId: string): Promise<{
  apiKey: string
  model: string
  maxTokens: number
  label: string
}> {
  const { huggingfaceApiKey, huggingfaceModels } = await getAiConfig()
  const entry = huggingfaceModels.find((m) => m.id === modelId)
  if (!entry) {
    throw new Error(`AI model not found: ${modelId}. Update Settings → AI.`)
  }
  if (!huggingfaceApiKey) {
    throw new Error(
      'HuggingFace API key missing. Add it in Settings → AI, set SUPABASE_SERVICE_ROLE_KEY in .env, then restart: npm run api:dev',
    )
  }
  return {
    apiKey: huggingfaceApiKey,
    model: entry.model,
    maxTokens: entry.maxTokens,
    label: entry.label,
  }
}

export async function updateProjectData(
  id: string,
  patch: Record<string, string>,
): Promise<void> {
  const supabase = getSupabase()
  const project = await fetchProject(id)
  const { error } = await supabase
    .from('projects')
    .update({
      data: { ...project.data, ...patch },
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
  if (error) throw error
}
