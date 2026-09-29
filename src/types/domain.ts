export interface CursorBuildTemplate {
  id: string
  name: string
  siteTypeId: string | null
  folder: string
}

export interface CursorBuildRules {
  templates: CursorBuildTemplate[]
  rules: Record<string, string>
}

export function emptyCursorBuildRules(): CursorBuildRules {
  return { templates: [], rules: {} }
}

function asRuleMap(value: unknown): Record<string, string> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  const out: Record<string, string> = {}
  for (const [key, text] of Object.entries(value as Record<string, unknown>)) {
    if (typeof text === 'string') out[key] = text
  }
  return out
}

export function normalizeCursorBuildRules(value: unknown): CursorBuildRules {
  const empty = emptyCursorBuildRules()
  if (!value || typeof value !== 'object' || Array.isArray(value)) return empty
  const raw = value as Record<string, unknown>

  if (Array.isArray(raw.templates) && raw.rules && typeof raw.rules === 'object' && !Array.isArray(raw.rules)) {
    const named = raw.templates
      .map((item) => {
        if (!item || typeof item !== 'object') return null
        const row = item as Record<string, unknown>
        const id = String(row.id ?? '').trim()
        if (!id) return null
        const name = String(row.name ?? id).trim() || id
        const folder = String(row.folder ?? '').trim() || id
        const siteTypeId = String(row.siteTypeId ?? '').trim() || null
        return { id, name, folder, siteTypeId }
      })
      .filter((t): t is CursorBuildTemplate => t != null)

    const flat = asRuleMap(raw.rules)
    const nestedValues = Object.values(raw.rules as Record<string, unknown>)
    const isFlat = nestedValues.every((v) => typeof v === 'string')
    if (isFlat && flat) {
      for (const id of Object.keys(flat)) {
        if (!named.some((t) => t.id === id)) {
          named.push({ id, name: id, folder: id, siteTypeId: null })
        }
      }
      return { templates: named, rules: flat }
    }

    const templates: CursorBuildTemplate[] = []
    const rules: Record<string, string> = {}
    const sources = named.length > 0 ? named : Object.keys(raw.rules as object).map((id) => ({
      id,
      name: id,
      folder: id,
      siteTypeId: null as string | null,
    }))
    for (const source of sources) {
      const bucket = (raw.rules as Record<string, unknown>)[source.id]
      const map = asRuleMap(bucket)
      if (!map) continue
      const keys = Object.keys(map)
      if (keys.length <= 1) {
        const key = keys[0]
        templates.push({
          ...source,
          siteTypeId: source.siteTypeId ?? (key && key !== '*' ? key : null),
        })
        rules[source.id] = key ? map[key] : ''
        continue
      }
      for (const key of keys) {
        const id = key === '*' ? source.id : `${source.id}:${key}`
        templates.push({
          id,
          name: source.name,
          folder: source.folder,
          siteTypeId: key === '*' ? null : key,
        })
        rules[id] = map[key]
      }
    }
    return templates.length > 0 ? { templates, rules } : empty
  }

  const templates: CursorBuildTemplate[] = []
  const rules: Record<string, string> = {}
  for (const [id, text] of Object.entries(raw)) {
    if (typeof text !== 'string' || id === 'templates' || id === 'rules') continue
    templates.push({ id, name: id, folder: id, siteTypeId: null })
    rules[id] = text
  }
  return templates.length > 0 ? { templates, rules } : empty
}

export interface SiteType {
  id: string
  name: string
  recordsTemplate: string
  siteTemplateId: string
  createdAt?: string
}

export interface HuggingFaceModel {
  id: string
  label: string
  model: string
  maxTokens: number
}

export interface AiConfig {
  huggingfaceApiKey: string
  huggingfaceModels: HuggingFaceModel[]
  replicateModelHint: string
  projectApiPublicUrl: string
}

export const defaultAiConfig = (): AiConfig => ({
  huggingfaceApiKey: '',
  huggingfaceModels: [],
  replicateModelHint: '',
  projectApiPublicUrl: '',
})

export interface Country {
  id: string
  name: string
  countryCode: string
  phoneFormat: string
  zipFormat: string
  city: string
}

export interface Placeholder {
  id: string
  name: string
  description: string
  scope: 'project' | 'prompt'
}

export interface PromptCustomPlaceholder {
  name: string
  description?: string
}

export interface Prompt {
  id: string
  siteTypeId: string | null
  title: string
  content: string
  customPlaceholders: PromptCustomPlaceholder[]
  createdAt?: string
  updatedAt?: string
}

export interface ChecklistTemplate {
  id: string
  siteTypeId: string | null
  name: string
  items: string[]
}

export type StepType =
  | 'prompt'
  | 'instruction'
  | 'data_form'
  | 'checklist'
  | 'branch'
  | 'export'

export interface DataFormField {
  id: string
  label: string
  key: string
  type: 'text' | 'textarea' | 'password' | 'country' | 'proxy' | 'login'
  placeholder?: string
  note?: string
  maxLength?: number
}

export interface BaseStep {
  id: string
  type: StepType
  title: string
  resultKey?: string
  note?: string
  stepTemplateId?: string
}

export interface PromptStep extends BaseStep {
  type: 'prompt'
  promptId: string | null
  /** Settings → AI model id; required for AI generate on Process */
  aiModelId?: string | null
}

export interface InstructionStep extends BaseStep {
  type: 'instruction'
  content: string
}

export interface DataFormStep extends BaseStep {
  type: 'data_form'
  fields: DataFormField[]
}

export interface ChecklistStep extends BaseStep {
  type: 'checklist'
  templateId: string | null
}

export interface BranchOption {
  id: string
  label: string
  value: string
  steps: ProcessStep[]
}

export interface BranchStep extends BaseStep {
  type: 'branch'
  dataKey: string
  options: BranchOption[]
}

export interface ExportStep extends BaseStep {
  type: 'export'
  templateId?: string | null
}

export type ProcessStep =
  | PromptStep
  | InstructionStep
  | DataFormStep
  | ChecklistStep
  | BranchStep
  | ExportStep

export interface StepTemplate {
  id: string
  name: string
  step: ProcessStep
  createdAt?: string
}

export interface ProcessTemplate {
  id: string
  siteTypeId: string | null
  name: string
  steps: ProcessStep[]
}

export type ProjectStatus = 'active' | 'done' | 'archived'

export interface ProjectProgressEntry {
  done?: boolean
  branchChoice?: string
  checklistDone?: string[]
}

export interface Project {
  id: string
  siteTypeId: string | null
  processTemplateId: string | null
  name: string
  status: ProjectStatus
  data: Record<string, string>
  progress: Record<string, ProjectProgressEntry>
  createdAt?: string
  updatedAt?: string
}

export interface CharGeneratorSettings {
  length: number
  useUppercase: boolean
  useLowercase: boolean
  useNumbers: boolean
  useSymbols: boolean
  requireExclamation: boolean
}

export type PasswordGeneratorSettings = CharGeneratorSettings

export interface ProxyGeneratorSettings extends CharGeneratorSettings {
  template: string
}

export const defaultPasswordGeneratorSettings = (): PasswordGeneratorSettings => ({
  length: 16,
  useUppercase: true,
  useLowercase: true,
  useNumbers: true,
  useSymbols: true,
  requireExclamation: false,
})

export const defaultProxyGeneratorSettings = (): ProxyGeneratorSettings => ({
  template:
    'geo.iproyal.com:11203:USER:PASS_country-{COUNTRY}_session-{SESSION}_lifetime-10m',
  length: 8,
  useUppercase: true,
  useLowercase: true,
  useNumbers: true,
  useSymbols: false,
  requireExclamation: false,
})

export interface LoginGeneratorTemplate {
  id: string
  name: string
  pattern: string
}

export interface LoginGeneratorSettings {
  templates: LoginGeneratorTemplate[]
}

export const defaultLoginGeneratorSettings = (): LoginGeneratorSettings => ({
  templates: [
    {
      id: 'first-letter-last-year',
      name: 'Letter + last name + year',
      pattern: '{FIRST_NAME:1}{LAST_NAME}{YEAR:-2}',
    },
    {
      id: 'first-last3-year',
      name: 'First name + last name start + year',
      pattern: '{FIRST_NAME}{LAST_NAME:3}{YEAR:-2}',
    },
    {
      id: 'last-letter-year',
      name: 'Last name + letter + year',
      pattern: '{LAST_NAME}{FIRST_NAME:1}{YEAR:-2}',
    },
  ],
})

