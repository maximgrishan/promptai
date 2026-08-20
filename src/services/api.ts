import { supabase } from '../lib/supabaseClient'
import type {
  ChecklistTemplate,
  Country,
  Placeholder,
  ProcessStep,
  ProcessTemplate,
  Project,
  ProjectProgressEntry,
  ProjectStatus,
  Prompt,
  PromptCustomPlaceholder,
  SiteType,
  StepTemplate,
} from '../types/domain'

function rowToSiteType(r: any): SiteType {
  return {
    id: r.id,
    name: r.name,
    recordsTemplate: r.records_template ?? '',
    siteTemplateId: r.site_template_id ?? 'webcopy',
    createdAt: r.created_at,
  }
}
function rowToCountry(r: any): Country {
  return {
    id: r.id,
    name: r.name,
    countryCode: r.country_code ?? '',
    phoneFormat: r.phone_format ?? '',
    zipFormat: r.zip_format ?? '',
    city: r.city ?? '',
  }
}
function rowToPlaceholder(r: any): Placeholder {
  return {
    id: r.id,
    name: r.name,
    description: r.description ?? '',
    scope: r.scope ?? 'project',
  }
}
function rowToPrompt(r: any): Prompt {
  return {
    id: r.id,
    siteTypeId: r.site_type_id,
    title: r.title,
    content: r.content ?? '',
    customPlaceholders: (r.custom_placeholders ?? []) as PromptCustomPlaceholder[],
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }
}
function rowToChecklist(r: any): ChecklistTemplate {
  return {
    id: r.id,
    siteTypeId: r.site_type_id,
    name: r.name,
    items: r.items ?? [],
  }
}
function rowToStepTemplate(r: any): StepTemplate {
  return {
    id: r.id,
    name: r.name,
    step: r.step as ProcessStep,
    createdAt: r.created_at,
  }
}
function rowToProcess(r: any): ProcessTemplate {
  return {
    id: r.id,
    siteTypeId: r.site_type_id,
    name: r.name,
    steps: (r.steps ?? []) as ProcessStep[],
  }
}
function rowToProject(r: any): Project {
  return {
    id: r.id,
    siteTypeId: r.site_type_id,
    processTemplateId: r.process_template_id,
    name: r.name,
    status: r.status as ProjectStatus,
    data: r.data ?? {},
    progress: r.progress ?? {},
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }
}

function unlinkStepsRecursive(steps: ProcessStep[], templateId: string): ProcessStep[] {
  return steps.map((step) => {
    const updated = { ...step }
    if (updated.stepTemplateId === templateId) {
      updated.stepTemplateId = undefined
    }
    if (step.type === 'branch') {
      const branchStep = updated as any
      branchStep.options = branchStep.options.map((opt: any) => ({
        ...opt,
        steps: unlinkStepsRecursive(opt.steps, templateId),
      }))
    }
    return updated
  })
}

function updateStepsWithTemplate(steps: ProcessStep[], templateId: string, newStep: ProcessStep): ProcessStep[] {
  return steps.map((step) => {
    let updated = { ...step }
    if (updated.stepTemplateId === templateId) {
      updated = { ...newStep, id: step.id, stepTemplateId: templateId }
    }
    if (step.type === 'branch') {
      const branchStep = updated as any
      branchStep.options = branchStep.options.map((opt: any) => ({
        ...opt,
        steps: updateStepsWithTemplate(opt.steps, templateId, newStep),
      }))
    }
    return updated
  })
}

export const api = {
  // ---------- site_types ----------
  async listSiteTypes(): Promise<SiteType[]> {
    const { data, error } = await supabase
      .from('site_types')
      .select('*')
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []).map(rowToSiteType)
  },
  async createSiteType(name: string): Promise<SiteType> {
    const { data, error } = await supabase
      .from('site_types')
      .insert({ name, site_template_id: 'webcopy' })
      .select()
      .single()
    if (error) throw error
    return rowToSiteType(data)
  },
  async updateSiteType(id: string, patch: Partial<SiteType>): Promise<void> {
    const update: Record<string, unknown> = {}
    if (patch.name !== undefined) update.name = patch.name
    if (patch.recordsTemplate !== undefined) update.records_template = patch.recordsTemplate
    if (patch.siteTemplateId !== undefined) update.site_template_id = patch.siteTemplateId
    const { error } = await supabase.from('site_types').update(update).eq('id', id)
    if (error) throw error
  },
  async deleteSiteType(id: string): Promise<void> {
    const { error } = await supabase.from('site_types').delete().eq('id', id)
    if (error) throw error
  },

  // ---------- countries ----------
  async listCountries(): Promise<Country[]> {
    const { data, error } = await supabase
      .from('countries')
      .select('*')
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []).map(rowToCountry)
  },
  async createCountry(payload: Omit<Country, 'id'>): Promise<Country> {
    const { data, error } = await supabase
      .from('countries')
      .insert({
        name: payload.name,
        country_code: payload.countryCode,
        phone_format: payload.phoneFormat,
        zip_format: payload.zipFormat,
        city: payload.city,
      })
      .select()
      .single()
    if (error) throw error
    return rowToCountry(data)
  },
  async updateCountry(id: string, patch: Partial<Country>): Promise<void> {
    const { error } = await supabase
      .from('countries')
      .update({
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.countryCode !== undefined ? { country_code: patch.countryCode } : {}),
        ...(patch.phoneFormat !== undefined ? { phone_format: patch.phoneFormat } : {}),
        ...(patch.zipFormat !== undefined ? { zip_format: patch.zipFormat } : {}),
        ...(patch.city !== undefined ? { city: patch.city } : {}),
      })
      .eq('id', id)
    if (error) throw error
  },
  async deleteCountry(id: string): Promise<void> {
    const { error } = await supabase.from('countries').delete().eq('id', id)
    if (error) throw error
  },

  // ---------- placeholders ----------
  async listPlaceholders(): Promise<Placeholder[]> {
    const { data, error } = await supabase
      .from('placeholders')
      .select('*')
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []).map(rowToPlaceholder)
  },
  async createPlaceholder(p: Omit<Placeholder, 'id'>): Promise<Placeholder> {
    const { data, error } = await supabase
      .from('placeholders')
      .insert({
        name: p.name,
        description: p.description,
        scope: p.scope,
      })
      .select()
      .single()
    if (error) throw error
    return rowToPlaceholder(data)
  },
  async updatePlaceholder(id: string, patch: Partial<Placeholder>): Promise<void> {
    const { error } = await supabase
      .from('placeholders')
      .update({
        name: patch.name,
        description: patch.description,
        scope: patch.scope,
      })
      .eq('id', id)
    if (error) throw error
  },
  async deletePlaceholder(id: string): Promise<void> {
    const { error } = await supabase.from('placeholders').delete().eq('id', id)
    if (error) throw error
  },

  // ---------- prompts ----------
  async listPrompts(): Promise<Prompt[]> {
    const { data, error } = await supabase
      .from('prompts')
      .select('*')
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []).map(rowToPrompt)
  },
  async createPrompt(p: Omit<Prompt, 'id'>): Promise<Prompt> {
    const { data, error } = await supabase
      .from('prompts')
      .insert({
        site_type_id: p.siteTypeId,
        title: p.title,
        content: p.content,
        custom_placeholders: p.customPlaceholders,
      })
      .select()
      .single()
    if (error) throw error
    return rowToPrompt(data)
  },
  async updatePrompt(id: string, patch: Partial<Prompt>): Promise<void> {
    const { error } = await supabase
      .from('prompts')
      .update({
        site_type_id: patch.siteTypeId,
        title: patch.title,
        content: patch.content,
        custom_placeholders: patch.customPlaceholders,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
    if (error) throw error
  },
  async deletePrompt(id: string): Promise<void> {
    const { error } = await supabase.from('prompts').delete().eq('id', id)
    if (error) throw error
  },

  // ---------- checklist_templates ----------
  async listChecklists(): Promise<ChecklistTemplate[]> {
    const { data, error } = await supabase
      .from('checklist_templates')
      .select('*')
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []).map(rowToChecklist)
  },
  async createChecklist(c: Omit<ChecklistTemplate, 'id'>): Promise<ChecklistTemplate> {
    const { data, error } = await supabase
      .from('checklist_templates')
      .insert({
        site_type_id: c.siteTypeId,
        name: c.name,
        items: c.items,
      })
      .select()
      .single()
    if (error) throw error
    return rowToChecklist(data)
  },
  async updateChecklist(id: string, patch: Partial<ChecklistTemplate>): Promise<void> {
    const { error } = await supabase
      .from('checklist_templates')
      .update({
        site_type_id: patch.siteTypeId,
        name: patch.name,
        items: patch.items,
      })
      .eq('id', id)
    if (error) throw error
  },
  async deleteChecklist(id: string): Promise<void> {
    const { error } = await supabase.from('checklist_templates').delete().eq('id', id)
    if (error) throw error
  },

  // ---------- step_templates ----------
  async listStepTemplates(): Promise<StepTemplate[]> {
    const { data, error } = await supabase
      .from('step_templates')
      .select('*')
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []).map(rowToStepTemplate)
  },
  async createStepTemplate(name: string, step: ProcessStep): Promise<StepTemplate> {
    const { data, error } = await supabase
      .from('step_templates')
      .insert({
        name,
        step,
      })
      .select()
      .single()
    if (error) throw error
    return rowToStepTemplate(data)
  },
  async updateStepTemplate(id: string, patch: Partial<StepTemplate>): Promise<void> {
    const update: Record<string, unknown> = {}
    if (patch.name !== undefined) update.name = patch.name
    if (patch.step !== undefined) update.step = patch.step
    const { error } = await supabase.from('step_templates').update(update).eq('id', id)
    if (error) throw error

    if (patch.step !== undefined) {
      const { data: processes, error: fetchError } = await supabase
        .from('process_templates')
        .select('id, steps')
      if (fetchError) throw fetchError

      for (const proc of processes ?? []) {
        const steps = (proc.steps ?? []) as ProcessStep[]
        const updated = updateStepsWithTemplate(steps, id, patch.step)
        const { error: updateError } = await supabase
          .from('process_templates')
          .update({ steps: updated })
          .eq('id', proc.id)
        if (updateError) throw updateError
      }
    }
  },
  async deleteStepTemplate(id: string): Promise<void> {
    const { error } = await supabase.from('step_templates').delete().eq('id', id)
    if (error) throw error
  },
  async unlinkStepTemplate(templateId: string): Promise<void> {
    const { data: processes, error: fetchError } = await supabase
      .from('process_templates')
      .select('id, steps')
    if (fetchError) throw fetchError

    for (const proc of processes ?? []) {
      const steps = (proc.steps ?? []) as ProcessStep[]
      const updated = unlinkStepsRecursive(steps, templateId)
      const { error: updateError } = await supabase
        .from('process_templates')
        .update({ steps: updated })
        .eq('id', proc.id)
      if (updateError) throw updateError
    }
  },

  // ---------- process_templates ----------
  async listProcesses(): Promise<ProcessTemplate[]> {
    const { data, error } = await supabase
      .from('process_templates')
      .select('*')
      .order('created_at', { ascending: true })
    if (error) throw error
    return (data ?? []).map(rowToProcess)
  },
  async createProcess(p: Omit<ProcessTemplate, 'id'>): Promise<ProcessTemplate> {
    const { data, error } = await supabase
      .from('process_templates')
      .insert({
        site_type_id: p.siteTypeId,
        name: p.name,
        steps: p.steps,
      })
      .select()
      .single()
    if (error) throw error
    return rowToProcess(data)
  },
  async updateProcess(id: string, patch: Partial<ProcessTemplate>): Promise<void> {
    const { error } = await supabase
      .from('process_templates')
      .update({
        site_type_id: patch.siteTypeId,
        name: patch.name,
        steps: patch.steps,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
    if (error) throw error
  },
  async deleteProcess(id: string): Promise<void> {
    const { error } = await supabase.from('process_templates').delete().eq('id', id)
    if (error) throw error
  },

  // ---------- projects ----------
  async listProjects(): Promise<Project[]> {
    const { data, error } = await supabase
      .from('projects')
      .select('*')
      .order('created_at', { ascending: false })
    if (error) throw error
    return (data ?? []).map(rowToProject)
  },
  async createProject(p: Omit<Project, 'id'>): Promise<Project> {
    const { data, error } = await supabase
      .from('projects')
      .insert({
        site_type_id: p.siteTypeId,
        process_template_id: p.processTemplateId,
        name: p.name,
        status: p.status,
        data: p.data,
        progress: p.progress,
      })
      .select()
      .single()
    if (error) throw error
    return rowToProject(data)
  },
  async updateProject(id: string, patch: Partial<Project>): Promise<void> {
    const update: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (patch.name !== undefined) update.name = patch.name
    if (patch.status !== undefined) update.status = patch.status
    if (patch.siteTypeId !== undefined) update.site_type_id = patch.siteTypeId
    if (patch.processTemplateId !== undefined) update.process_template_id = patch.processTemplateId
    if (patch.data !== undefined) update.data = patch.data
    if (patch.progress !== undefined) update.progress = patch.progress
    const { error } = await supabase.from('projects').update(update).eq('id', id)
    if (error) throw error
  },
  async deleteProject(id: string): Promise<void> {
    const { error } = await supabase.from('projects').delete().eq('id', id)
    if (error) throw error
  },
  async deleteProjects(ids: string[]): Promise<void> {
    if (ids.length === 0) return
    const { error } = await supabase.from('projects').delete().in('id', ids)
    if (error) throw error
  },

  // ---------- app settings ----------
  async getAppSettings(): Promise<any> {
    const { data, error } = await supabase
      .from('app_settings')
      .select('*')
      .eq('key', 'password_generator')
      .maybeSingle()
    if (error) throw error
    return data
  },
  async getAppSetting(key: string): Promise<any> {
    const { data, error } = await supabase
      .from('app_settings')
      .select('*')
      .eq('key', key)
      .maybeSingle()
    if (error) throw error
    return data
  },
  async updateAppSettings(key: string, value: any): Promise<void> {
    const { error } = await supabase
      .from('app_settings')
      .upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' })
    if (error) throw error
  },
}

export type ProjectProgress = Record<string, ProjectProgressEntry>
