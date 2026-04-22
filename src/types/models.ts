export type KeyFieldType = 'text' | 'textarea' | 'select'

export interface TemplateKey {
  id: string
  label: string
  type: KeyFieldType
  value: string
  options?: string[]
}

export interface PromptTemplate {
  id: string
  title: string
  category: string
  content: string
  notes?: string
}

export interface Site {
  id: string
  name: string
  domain: string
  sphere: string
  placeholders: Record<string, string>
  promptOverrides?: Record<string, PromptTemplate>
}

export interface ImportPayload {
  prompts: PromptTemplate[]
  keys: TemplateKey[]
  sites?: Site[]
}

export type StoreStatus = 'idle' | 'loading' | 'ready' | 'error'
