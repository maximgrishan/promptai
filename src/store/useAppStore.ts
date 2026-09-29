import { create } from 'zustand'
import { api } from '../services/api'
import { withNotify } from '../lib/notify'
import type {
  AiConfig,
  ChecklistTemplate,
  Country,
  CursorBuildRules,
  PasswordGeneratorSettings,
  Placeholder,
  ProcessStep,
  ProcessTemplate,
  Project,
  ProjectProgressEntry,
  Prompt,
  ProxyGeneratorSettings,
  LoginGeneratorSettings,
  SiteType,
  StepTemplate,
} from '../types/domain'
import { normalizeAiConfig } from '../lib/aiConfig'
import { normalizeLoginGeneratorSettings } from '../lib/loginGenerator'
import {
  defaultAiConfig,
  defaultLoginGeneratorSettings,
  defaultPasswordGeneratorSettings,
  defaultProxyGeneratorSettings,
  emptyCursorBuildRules,
  normalizeCursorBuildRules,
} from '../types/domain'
import { normalizeStep, normalizeSteps } from '../lib/steps'

type Status = 'idle' | 'loading' | 'ready' | 'error'

const progressSaveByProject = new Map<string, Promise<void>>()

function updateStepsWithTemplateInMemory(steps: ProcessStep[], templateId: string, newStep: ProcessStep): ProcessStep[] {
  return steps.map((step) => {
    let updated = { ...step }
    if (updated.stepTemplateId === templateId) {
      updated = { ...newStep, id: step.id, stepTemplateId: templateId }
    }
    if (step.type === 'branch') {
      const branchStep = updated as any
      branchStep.options = branchStep.options.map((opt: any) => ({
        ...opt,
        steps: updateStepsWithTemplateInMemory(opt.steps, templateId, newStep),
      }))
    }
    return updated
  })
}

interface AppState {
  status: Status
  error: string | null

  siteTypes: SiteType[]
  countries: Country[]
  placeholders: Placeholder[]
  prompts: Prompt[]
  checklists: ChecklistTemplate[]
  stepTemplates: StepTemplate[]
  processes: ProcessTemplate[]
  projects: Project[]
  passwordGeneratorSettings: PasswordGeneratorSettings
  proxyGeneratorSettings: ProxyGeneratorSettings
  loginGeneratorSettings: LoginGeneratorSettings
  aiConfig: AiConfig
  cursorBuildRules: CursorBuildRules

  init: () => Promise<void>

  // site types
  addSiteType: (name: string) => Promise<SiteType>
  updateSiteType: (id: string, patch: Partial<SiteType>) => Promise<void>
  removeSiteType: (id: string) => Promise<void>

  // countries
  addCountry: (c: Omit<Country, 'id'>) => Promise<Country>
  updateCountry: (id: string, patch: Partial<Country>) => Promise<void>
  removeCountry: (id: string) => Promise<void>

  // placeholders
  addPlaceholder: (p: Omit<Placeholder, 'id'>) => Promise<Placeholder>
  updatePlaceholder: (id: string, patch: Partial<Placeholder>) => Promise<void>
  removePlaceholder: (id: string) => Promise<void>

  // prompts
  addPrompt: (p: Omit<Prompt, 'id'>) => Promise<Prompt>
  updatePrompt: (id: string, patch: Partial<Prompt>) => Promise<void>
  removePrompt: (id: string) => Promise<void>

  // checklists
  addChecklist: (c: Omit<ChecklistTemplate, 'id'>) => Promise<ChecklistTemplate>
  updateChecklist: (id: string, patch: Partial<ChecklistTemplate>) => Promise<void>
  removeChecklist: (id: string) => Promise<void>

  // step templates
  addStepTemplate: (name: string, step: ProcessStep) => Promise<StepTemplate>
  updateStepTemplate: (id: string, patch: Partial<StepTemplate>) => Promise<void>
  removeStepTemplate: (id: string) => Promise<void>

  // processes
  addProcess: (p: Omit<ProcessTemplate, 'id'>) => Promise<ProcessTemplate>
  updateProcess: (id: string, patch: Partial<ProcessTemplate>) => Promise<void>
  updateProcessSteps: (id: string, steps: ProcessStep[]) => Promise<void>
  removeProcess: (id: string) => Promise<void>

  // projects
  addProject: (p: Omit<Project, 'id'>) => Promise<Project>
  updateProject: (id: string, patch: Partial<Project>) => Promise<void>
  setProjectData: (id: string, data: Record<string, string>) => Promise<void>
  setStepProgress: (
    projectId: string,
    stepId: string,
    entry: ProjectProgressEntry,
  ) => Promise<void>
  removeProject: (id: string) => Promise<void>
  removeProjects: (ids: string[]) => Promise<void>

  // password generator settings
  updatePasswordGeneratorSettings: (patch: Partial<PasswordGeneratorSettings>) => Promise<void>
  updateProxyGeneratorSettings: (patch: Partial<ProxyGeneratorSettings>) => Promise<void>
  updateLoginGeneratorSettings: (patch: Partial<LoginGeneratorSettings>) => Promise<void>
  updateAiConfig: (patch: Partial<AiConfig>) => Promise<void>
  updateCursorBuildRules: (rules: CursorBuildRules) => Promise<void>
  reset: () => void
}

export const useAppStore = create<AppState>((set, get) => ({
  status: 'idle',
  error: null,
  siteTypes: [],
  countries: [],
  placeholders: [],
  prompts: [],
  checklists: [],
  stepTemplates: [],
  processes: [],
  projects: [],
  passwordGeneratorSettings: defaultPasswordGeneratorSettings(),
  proxyGeneratorSettings: defaultProxyGeneratorSettings(),
  loginGeneratorSettings: defaultLoginGeneratorSettings(),
  aiConfig: defaultAiConfig(),
  cursorBuildRules: emptyCursorBuildRules(),

  reset() {
    set({
      status: 'idle',
      error: null,
      siteTypes: [],
      countries: [],
      placeholders: [],
      prompts: [],
      checklists: [],
      stepTemplates: [],
      processes: [],
      projects: [],
      passwordGeneratorSettings: defaultPasswordGeneratorSettings(),
      proxyGeneratorSettings: defaultProxyGeneratorSettings(),
      loginGeneratorSettings: defaultLoginGeneratorSettings(),
      aiConfig: defaultAiConfig(),
      cursorBuildRules: emptyCursorBuildRules(),
    })
  },

  async init() {
    if (get().status === 'loading' || get().status === 'ready') return
    set({ status: 'loading', error: null })
    try {
      const [siteTypes, countries, placeholders, prompts, checklists, stepTemplates, processes, projects, appSettings, aiSettings, cursorRulesRow, proxySettings, loginSettings] =
        await Promise.all([
          api.listSiteTypes(),
          api.listCountries(),
          api.listPlaceholders(),
          api.listPrompts(),
          api.listChecklists(),
          api.listStepTemplates(),
          api.listProcesses(),
          api.listProjects(),
          api.getAppSettings(),
          api.getAppSetting('ai_config'),
          api.getAppSetting('cursor_build_rules'),
          api.getAppSetting('proxy_generator'),
          api.getAppSetting('login_generator'),
        ])
      const passwordGeneratorSettings = {
        ...defaultPasswordGeneratorSettings(),
        ...(appSettings?.value ?? {}),
      }
      const proxyGeneratorSettings = {
        ...defaultProxyGeneratorSettings(),
        ...(proxySettings?.value ?? {}),
      }
      const loginGeneratorSettings = normalizeLoginGeneratorSettings(loginSettings?.value)
      const aiConfig = normalizeAiConfig(aiSettings?.value ?? {})
      const cursorBuildRules = normalizeCursorBuildRules(cursorRulesRow?.value)
      set({
        status: 'ready',
        siteTypes,
        countries,
        placeholders,
        prompts,
        checklists,
        stepTemplates: stepTemplates.map((t) => ({
          ...t,
          step: normalizeStep(t.step),
        })),
        processes: processes.map((p) => ({
          ...p,
          steps: normalizeSteps(p.steps),
        })),
        projects,
        passwordGeneratorSettings,
        proxyGeneratorSettings,
        loginGeneratorSettings,
        aiConfig,
        cursorBuildRules,
      })
    } catch (err: any) {
      console.error(err)
      set({ status: 'error', error: err?.message ?? 'Failed to load data' })
    }
  },

  // ---- site types ----
  async addSiteType(name) {
    const created = await withNotify(() => api.createSiteType(name), 'Site type created')
    set({
      siteTypes: [
        ...get().siteTypes,
        {
          ...created,
          recordsTemplate: created.recordsTemplate ?? '',
          siteTemplateId: created.siteTemplateId ?? 'webcopy',
        },
      ],
    })
    return created
  },
  async updateSiteType(id, patch) {
    await withNotify(() => api.updateSiteType(id, patch))
    set({
      siteTypes: get().siteTypes.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    })
  },
  async removeSiteType(id) {
    await withNotify(() => api.deleteSiteType(id), 'Site type deleted')
    set({ siteTypes: get().siteTypes.filter((s) => s.id !== id) })
  },

  // ---- countries ----
  async addCountry(c) {
    const created = await withNotify(() => api.createCountry(c), 'Country added')
    set({ countries: [...get().countries, created] })
    return created
  },
  async updateCountry(id, patch) {
    await withNotify(() => api.updateCountry(id, patch))
    set({
      countries: get().countries.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    })
  },
  async removeCountry(id) {
    await withNotify(() => api.deleteCountry(id), 'Country deleted')
    set({ countries: get().countries.filter((c) => c.id !== id) })
  },

  // ---- placeholders ----
  async addPlaceholder(p) {
    const created = await withNotify(() => api.createPlaceholder(p), 'Placeholder added')
    set({ placeholders: [...get().placeholders, created] })
    return created
  },
  async updatePlaceholder(id, patch) {
    await withNotify(() => api.updatePlaceholder(id, patch))
    set({
      placeholders: get().placeholders.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    })
  },
  async removePlaceholder(id) {
    await withNotify(() => api.deletePlaceholder(id), 'Placeholder deleted')
    set({ placeholders: get().placeholders.filter((p) => p.id !== id) })
  },

  // ---- prompts ----
  async addPrompt(p) {
    const created = await withNotify(() => api.createPrompt(p), 'Prompt created')
    set({ prompts: [...get().prompts, created] })
    return created
  },
  async updatePrompt(id, patch) {
    await withNotify(() => api.updatePrompt(id, patch))
    set({
      prompts: get().prompts.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    })
  },
  async removePrompt(id) {
    await withNotify(() => api.deletePrompt(id), 'Prompt deleted')
    set({ prompts: get().prompts.filter((p) => p.id !== id) })
  },

  // ---- checklists ----
  async addChecklist(c) {
    const created = await withNotify(() => api.createChecklist(c), 'Checklist created')
    set({ checklists: [...get().checklists, created] })
    return created
  },
  async updateChecklist(id, patch) {
    await withNotify(() => api.updateChecklist(id, patch))
    set({
      checklists: get().checklists.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    })
  },
  async removeChecklist(id) {
    await withNotify(() => api.deleteChecklist(id), 'Checklist deleted')
    set({ checklists: get().checklists.filter((c) => c.id !== id) })
  },

  // ---- step templates ----
  async addStepTemplate(name, step) {
    const created = await withNotify(() => api.createStepTemplate(name, step), 'Step template created')
    set({ stepTemplates: [...get().stepTemplates, created] })
    return created
  },
  async updateStepTemplate(id, patch) {
    await withNotify(() => api.updateStepTemplate(id, patch))
    
    const updatedTemplates = get().stepTemplates.map((s) => (s.id === id ? { ...s, ...patch } : s))
    
    if (patch.step !== undefined) {
      const updatedProcesses = get().processes.map((proc) => ({
        ...proc,
        steps: updateStepsWithTemplateInMemory(proc.steps, id, patch.step!),
      }))
      set({
        stepTemplates: updatedTemplates,
        processes: updatedProcesses,
      })
    } else {
      set({ stepTemplates: updatedTemplates })
    }
  },
  async removeStepTemplate(id) {
    await withNotify(() => api.unlinkStepTemplate(id), 'Step template unlinked from all steps')
    await api.deleteStepTemplate(id)
    set({ stepTemplates: get().stepTemplates.filter((s) => s.id !== id) })
  },

  // ---- processes ----
  async addProcess(p) {
    const created = await withNotify(() => api.createProcess(p), 'Process created')
    set({ processes: [...get().processes, created] })
    return created
  },
  async updateProcess(id, patch) {
    await withNotify(() => api.updateProcess(id, patch))
    set({
      processes: get().processes.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    })
  },
  async updateProcessSteps(id, steps) {
    await withNotify(() => api.updateProcess(id, { steps }))
    set({
      processes: get().processes.map((p) => (p.id === id ? { ...p, steps } : p)),
    })
  },
  async removeProcess(id) {
    await withNotify(() => api.deleteProcess(id), 'Process deleted')
    set({ processes: get().processes.filter((p) => p.id !== id) })
  },

  // ---- projects ----
  async addProject(p) {
    const created = await withNotify(() => api.createProject(p), 'Project created')
    set({ projects: [created, ...get().projects] })
    return created
  },
  async updateProject(id, patch) {
    await withNotify(() => api.updateProject(id, patch))
    set({
      projects: get().projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    })
  },
  async setProjectData(id, data) {
    await withNotify(() => api.updateProject(id, { data }))
    set({
      projects: get().projects.map((p) => (p.id === id ? { ...p, data } : p)),
    })
  },
  async setStepProgress(projectId, stepId, entry) {
    const project = get().projects.find((p) => p.id === projectId)
    if (!project) return
    const nextProgress = { ...project.progress, [stepId]: { ...project.progress[stepId], ...entry } }
    set({
      projects: get().projects.map((p) =>
        p.id === projectId ? { ...p, progress: nextProgress } : p,
      ),
    })
    const prev = progressSaveByProject.get(projectId) ?? Promise.resolve()
    const next = prev
      .catch(() => undefined)
      .then(async () => {
        const latest = get().projects.find((p) => p.id === projectId)
        if (!latest) return
        await withNotify(() => api.updateProject(projectId, { progress: latest.progress }), null)
      })
    progressSaveByProject.set(projectId, next)
    await next
  },
  async removeProject(id) {
    await withNotify(() => api.deleteProject(id), 'Project deleted')
    set({ projects: get().projects.filter((p) => p.id !== id) })
  },
  async removeProjects(ids) {
    if (ids.length === 0) return
    await withNotify(() => api.deleteProjects(ids), `${ids.length} projects deleted`)
    const gone = new Set(ids)
    set({ projects: get().projects.filter((p) => !gone.has(p.id)) })
  },

  // ---- password generator settings ----
  async updatePasswordGeneratorSettings(patch) {
    const updated = {
      ...get().passwordGeneratorSettings,
      ...patch,
    }
    set({ passwordGeneratorSettings: updated })
    try {
      await api.updateAppSettings('password_generator', updated)
    } catch (err) {
      console.error('Failed to save password generator settings:', err)
    }
  },

  async updateProxyGeneratorSettings(patch) {
    const updated = {
      ...get().proxyGeneratorSettings,
      ...patch,
    }
    set({ proxyGeneratorSettings: updated })
    try {
      await api.updateAppSettings('proxy_generator', updated)
    } catch (err) {
      console.error('Failed to save proxy generator settings:', err)
    }
  },

  async updateLoginGeneratorSettings(patch) {
    const updated = normalizeLoginGeneratorSettings({
      ...get().loginGeneratorSettings,
      ...patch,
    })
    set({ loginGeneratorSettings: updated })
    try {
      await api.updateAppSettings('login_generator', updated)
    } catch (err) {
      console.error('Failed to save login generator settings:', err)
    }
  },

  async updateAiConfig(patch) {
    const updated = normalizeAiConfig({ ...get().aiConfig, ...patch })
    set({ aiConfig: updated })
    try {
      await api.updateAppSettings('ai_config', updated)
    } catch (err) {
      console.error('Failed to save AI settings:', err)
      throw err
    }
  },

  async updateCursorBuildRules(rules: CursorBuildRules) {
    set({ cursorBuildRules: rules })
    try {
      await api.updateAppSettings('cursor_build_rules', rules)
    } catch (err) {
      console.error('Failed to save cursor build rules:', err)
      throw err
    }
  },
}))
