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

export type CursorBuildRulesMap = Record<string, string>

export async function fetchCursorBuildRules(): Promise<CursorBuildRulesMap> {
  const { supabaseUrl, supabaseServiceKey } = getRuntimeConfig()
  if (!supabaseUrl || !supabaseServiceKey) return {}
  const supabase = getSupabase()
  const { data, error } = await supabase
    .from('app_settings')
    .select('value')
    .eq('key', 'cursor_build_rules')
    .maybeSingle()
  if (error) throw error
  const value = data?.value
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const out: CursorBuildRulesMap = {}
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    if (typeof v === 'string') out[k] = v
  }
  return out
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
