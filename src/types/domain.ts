export type CursorBuildRules = Record<string, string>

export const CURSOR_BUILD_TEMPLATE_IDS = ['webcopy'] as const

export type CursorBuildTemplateId = (typeof CURSOR_BUILD_TEMPLATE_IDS)[number]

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
  type: 'text' | 'textarea' | 'password' | 'country' | 'proxy'
  placeholder?: string
  note?: string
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

