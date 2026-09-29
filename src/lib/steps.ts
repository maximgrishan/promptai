import type {
  BranchOption,
  BranchStep,
  ChecklistStep,
  DataFormStep,
  ExportStep,
  InstructionStep,
  ProcessStep,
  PromptStep,
  StepType,
} from '../types/domain'

export function genId() {
  return crypto.randomUUID()
}

export function newStep(type: StepType): ProcessStep {
  const id = genId()
  switch (type) {
    case 'prompt':
      return { id, type, title: 'Prompt step', promptId: null } satisfies PromptStep
    case 'instruction':
      return { id, type, title: 'Instruction', content: '' } satisfies InstructionStep
    case 'data_form':
      return { id, type, title: 'Fill data', fields: [] } satisfies DataFormStep
    case 'checklist':
      return { id, type, title: 'Checklist', templateId: null } satisfies ChecklistStep
    case 'export':
      return { id, type, title: 'Export', templateId: null } satisfies ExportStep
    case 'branch':
      return {
        id,
        type,
        title: 'Choose option',
        dataKey: 'CHOICE',
        options: [
          { id: genId(), label: 'Option A', value: 'a', steps: [] },
          { id: genId(), label: 'Option B', value: 'b', steps: [] },
        ],
      } satisfies BranchStep
  }
}

type PathSegment = string | { optionId: string }

export type StepPath = PathSegment[]

export function updateAtPath(
  steps: ProcessStep[],
  path: StepPath,
  updater: (list: ProcessStep[]) => ProcessStep[],
): ProcessStep[] {
  if (path.length === 0) return updater(steps)
  return steps.map((s) => {
    if (s.id !== path[0]) return s
    if (s.type !== 'branch') return s
    const optionSeg = path[1] as { optionId: string } | undefined
    if (!optionSeg) return s
    return {
      ...s,
      options: s.options.map((o) =>
        o.id === optionSeg.optionId
          ? { ...o, steps: updateAtPath(o.steps, path.slice(2), updater) }
          : o,
      ),
    }
  })
}

export function addStep(
  steps: ProcessStep[],
  path: StepPath,
  step: ProcessStep,
): ProcessStep[] {
  return updateAtPath(steps, path, (list) => [...list, step])
}

export function removeStep(
  steps: ProcessStep[],
  path: StepPath,
  stepId: string,
): ProcessStep[] {
  return updateAtPath(steps, path, (list) => list.filter((s) => s.id !== stepId))
}

export function moveStep(
  steps: ProcessStep[],
  path: StepPath,
  stepId: string,
  direction: -1 | 1,
): ProcessStep[] {
  return updateAtPath(steps, path, (list) => {
    const idx = list.findIndex((s) => s.id === stepId)
    if (idx < 0) return list
    const ni = idx + direction
    if (ni < 0 || ni >= list.length) return list
    const next = [...list]
    const tmp = next[idx]
    next[idx] = next[ni]
    next[ni] = tmp
    return next
  })
}

export function updateStep(
  steps: ProcessStep[],
  path: StepPath,
  stepId: string,
  patch: Partial<ProcessStep>,
): ProcessStep[] {
  return updateAtPath(steps, path, (list) =>
    list.map((s) => (s.id === stepId ? ({ ...s, ...patch } as ProcessStep) : s)),
  )
}

export function updateBranchOption(
  steps: ProcessStep[],
  path: StepPath,
  branchId: string,
  optionId: string,
  patch: Partial<BranchOption>,
): ProcessStep[] {
  return updateAtPath(steps, path, (list) =>
    list.map((s) => {
      if (s.id !== branchId || s.type !== 'branch') return s
      return {
        ...s,
        options: s.options.map((o) => (o.id === optionId ? { ...o, ...patch } : o)),
      }
    }),
  )
}

export function addBranchOption(
  steps: ProcessStep[],
  path: StepPath,
  branchId: string,
): ProcessStep[] {
  return updateAtPath(steps, path, (list) =>
    list.map((s) => {
      if (s.id !== branchId || s.type !== 'branch') return s
      const idx = s.options.length + 1
      return {
        ...s,
        options: [
          ...s.options,
          { id: genId(), label: `Option ${idx}`, value: `opt_${idx}`, steps: [] },
        ],
      }
    }),
  )
}

export function removeBranchOption(
  steps: ProcessStep[],
  path: StepPath,
  branchId: string,
  optionId: string,
): ProcessStep[] {
  return updateAtPath(steps, path, (list) =>
    list.map((s) => {
      if (s.id !== branchId || s.type !== 'branch') return s
      return { ...s, options: s.options.filter((o) => o.id !== optionId) }
    }),
  )
}

/**
 * Flatten visible steps for the runner, expanding chosen branches.
 */
export interface FlatStep {
  step: ProcessStep
  path: StepPath
  depth: number
}

/** Legacy processes may still store `ai_generate`; coerce to `prompt`. */
export function normalizeStep(step: ProcessStep): ProcessStep {
  if ((step as { type: string }).type === 'ai_generate') {
    const s = step as ProcessStep & { promptId?: string | null }
    return {
      id: s.id,
      type: 'prompt',
      title: s.title,
      promptId: s.promptId ?? null,
      resultKey: s.resultKey,
      aiModelId: (s as PromptStep).aiModelId ?? null,
      note: s.note,
      stepTemplateId: s.stepTemplateId,
    } satisfies PromptStep
  }
  if (step.type === 'branch') {
    return {
      ...step,
      options: step.options.map((o) => ({
        ...o,
        steps: o.steps.map(normalizeStep),
      })),
    }
  }
  return step
}

export function normalizeSteps(steps: ProcessStep[]): ProcessStep[] {
  return steps.map(normalizeStep)
}

export function flattenSteps(
  steps: ProcessStep[],
  choices: Record<string, string>,
  path: StepPath = [],
  depth = 0,
): FlatStep[] {
  const out: FlatStep[] = []
  for (const step of steps) {
    out.push({ step, path, depth })
    if (step.type === 'branch') {
      const chosen = choices[step.id]
      if (chosen) {
        const opt = step.options.find((o) => o.id === chosen)
        if (opt) {
          out.push(
            ...flattenSteps(
              opt.steps,
              choices,
              [...path, step.id, { optionId: opt.id }],
              depth + 1,
            ),
          )
        }
      }
    }
  }
  return out
}
