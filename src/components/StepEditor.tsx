import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Menu,
  Modal,
  Select,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core'
import { BufferedTextInput, BufferedTextarea } from './BufferedInput'
import { useAppStore } from '../store/useAppStore'
import {
  IconArrowDown,
  IconArrowUp,
  IconChevronDown,
  IconClipboardCheck,
  IconForms,
  IconGripVertical,
  IconPlus,
  IconSparkles,
  IconStack2,
  IconAlignLeft,
  IconTrash,
  IconBookmark,
  IconPackage,
} from '@tabler/icons-react'
import { useState } from 'react'
import type {
  BranchStep,
  ChecklistStep,
  ChecklistTemplate,
  DataFormField,
  DataFormStep,
  ExportStep,
  InstructionStep,
  ProcessStep,
  Prompt,
  PromptStep,
  StepTemplate,
  StepType,
} from '../types/domain'
import { huggingFaceModelOptions } from '../lib/aiConfig'
import {
  addBranchOption,
  addStep,
  moveStep,
  newStep,
  removeBranchOption,
  removeStep,
  updateBranchOption,
  updateStep,
  type StepPath,
} from '../lib/steps'

interface Props {
  steps: ProcessStep[]
  prompts: Prompt[]
  checklists: ChecklistTemplate[]
  stepTemplates: StepTemplate[]
  onAddStepTemplate: (name: string, step: ProcessStep) => Promise<StepTemplate>
  onRemoveStepTemplate: (id: string) => Promise<void>
  onChange: (next: ProcessStep[]) => void
}

const stepTypeMeta: Record<StepType, { label: string; icon: any }> = {
  prompt: { label: 'Prompt', icon: IconSparkles },
  instruction: { label: 'Instruction', icon: IconAlignLeft },
  data_form: { label: 'Data form', icon: IconForms },
  checklist: { label: 'Checklist', icon: IconClipboardCheck },
  branch: { label: 'Branch (choice)', icon: IconStack2 },
  export: { label: 'Export', icon: IconPackage },
}

export function StepEditor({ steps, prompts, checklists, stepTemplates, onAddStepTemplate, onRemoveStepTemplate, onChange }: Props) {
  return (
    <StepList
      steps={steps}
      path={[]}
      prompts={prompts}
      checklists={checklists}
      stepTemplates={stepTemplates}
      onAddStepTemplate={onAddStepTemplate}
      onRemoveStepTemplate={onRemoveStepTemplate}
      onChange={onChange}
      rootSteps={steps}
    />
  )
}

export interface ListProps extends Props {
  path: StepPath
  rootSteps: ProcessStep[]
  disabled?: boolean
}

export function StepList({ steps, path, prompts, checklists, stepTemplates, onAddStepTemplate, onRemoveStepTemplate, onChange, rootSteps, disabled = false }: ListProps) {
  const handleAdd = (type: StepType) => {
    onChange(addStep(rootSteps, path, newStep(type)))
  }

  const handleAddFromTemplate = (template: StepTemplate) => {
    const newStep = { 
      ...template.step, 
      id: Math.random().toString(36).substr(2, 9),
      stepTemplateId: template.id 
    }
    onChange(addStep(rootSteps, path, newStep))
  }

  return (
    <Stack gap={10}>
      {steps.map((step) => (
        <StepCard
          key={step.id}
          step={step}
          path={path}
          rootSteps={rootSteps}
          prompts={prompts}
          checklists={checklists}
          stepTemplates={stepTemplates}
          onAddStepTemplate={onAddStepTemplate}
          onRemoveStepTemplate={onRemoveStepTemplate}
          onChange={onChange}
          disabled={disabled}
        />
      ))}

      {!disabled && <Menu position="bottom-start">
        <Menu.Target>
          <Button
            variant="light"
            leftSection={<IconPlus size={14} />}
            rightSection={<IconChevronDown size={14} />}
          >
            Add step
          </Button>
        </Menu.Target>
        <Menu.Dropdown mah={360} style={{ overflowY: 'auto' }}>
          {(Object.keys(stepTypeMeta) as StepType[]).map((t) => {
            const Icon = stepTypeMeta[t].icon
            return (
              <Menu.Item key={t} leftSection={<Icon size={14} />} onClick={() => handleAdd(t)}>
                {stepTypeMeta[t].label}
              </Menu.Item>
            )
          })}
          {stepTemplates.length > 0 && <Menu.Divider />}
          {stepTemplates.map((template) => (
            <Menu.Item
              key={template.id}
              leftSection={<IconBookmark size={14} />}
              onClick={() => handleAddFromTemplate(template)}
            >
              {template.name}
            </Menu.Item>
          ))}
        </Menu.Dropdown>
      </Menu>}
    </Stack>
  )
}

function StepCard({
  step,
  path,
  rootSteps,
  prompts,
  checklists,
  stepTemplates,
  onAddStepTemplate,
  onRemoveStepTemplate,
  onChange,
  disabled = false,
}: {
  step: ProcessStep
  path: StepPath
  rootSteps: ProcessStep[]
  prompts: Prompt[]
  checklists: ChecklistTemplate[]
  stepTemplates: StepTemplate[]
  onAddStepTemplate: (name: string, step: ProcessStep) => Promise<StepTemplate>
  onRemoveStepTemplate: (id: string) => Promise<void>
  onChange: (next: ProcessStep[]) => void
  disabled?: boolean
}) {
  const Icon = stepTypeMeta[step.type].icon
  const [saveModalOpen, setSaveModalOpen] = useState(false)
  const [templateName, setTemplateName] = useState(step.title)

  const linkedTemplate = step.stepTemplateId ? stepTemplates.find((t) => t.id === step.stepTemplateId) : null
  const displayStep = linkedTemplate ? linkedTemplate.step : step

  const handlePatch = (patch: Partial<ProcessStep>) => {
    onChange(updateStep(rootSteps, path, step.id, patch))
  }

  const handleSaveAsTemplate = async () => {
    if (!templateName.trim()) return
    try {
      const cleanStep = JSON.parse(JSON.stringify(step))
      cleanStep.id = Math.random().toString(36).substr(2, 9)
      if (step.stepTemplateId) {
        await onAddStepTemplate(templateName.trim(), cleanStep)
      } else {
        const template = await onAddStepTemplate(templateName.trim(), cleanStep)
        handlePatch({ stepTemplateId: template.id })
      }
      setSaveModalOpen(false)
      setTemplateName(step.title)
    } catch (e) {
      console.error('Failed to save template:', e)
    }
  }

  return (
    <>
      <div
        style={{
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 12,
          padding: 14,
        }}
      >
        <Group gap="xs" mb="sm" align="center">
          <IconGripVertical size={14} style={{ color: 'var(--text-muted)' }} />
          <Icon size={16} style={{ color: 'var(--accent)' }} />
          <Badge variant="light" size="xs">
            {stepTypeMeta[step.type].label}
          </Badge>
          <BufferedTextInput
            value={displayStep.title}
            onCommit={(v) => handlePatch({ title: v })}
            style={{ flex: 1 }}
            disabled={disabled || !!step.stepTemplateId}
          />
          <Tooltip label={step.stepTemplateId ? 'Click to unlink from template' : 'Save as template'}>
            <ActionIcon
              variant={step.stepTemplateId ? 'filled' : 'subtle'}
              size="sm"
              onClick={() => {
                if (step.stepTemplateId) {
                  handlePatch({ stepTemplateId: undefined })
                } else {
                  setSaveModalOpen(true)
                }
              }}
            >
              <IconBookmark size={14} />
            </ActionIcon>
          </Tooltip>
          {!disabled && <Tooltip label="Move up">
            <ActionIcon
              variant="subtle"
              size="sm"
              onClick={() => onChange(moveStep(rootSteps, path, step.id, -1))}
            >
              <IconArrowUp size={14} />
            </ActionIcon>
          </Tooltip>}
          {!disabled && <Tooltip label="Move down">
            <ActionIcon
              variant="subtle"
              size="sm"
              onClick={() => onChange(moveStep(rootSteps, path, step.id, 1))}
            >
              <IconArrowDown size={14} />
            </ActionIcon>
          </Tooltip>}
          {!disabled && <ActionIcon
            variant="subtle"
            color="red"
            size="sm"
            onClick={() => onChange(removeStep(rootSteps, path, step.id))}
          >
            <IconTrash size={14} />
          </ActionIcon>}
        </Group>

      {displayStep.type === 'prompt' && (
        <PromptStepConfig step={displayStep as any} prompts={prompts} onPatch={handlePatch} disabled={disabled || !!step.stepTemplateId} />
      )}
      {displayStep.type === 'instruction' && (
        <InstructionStepConfig step={displayStep as any} onPatch={handlePatch} disabled={disabled || !!step.stepTemplateId} />
      )}
      {displayStep.type === 'data_form' && (
        <DataFormStepConfig step={displayStep as any} onPatch={handlePatch} disabled={disabled || !!step.stepTemplateId} />
      )}
      {displayStep.type === 'checklist' && (
        <ChecklistStepConfig step={displayStep as any} checklists={checklists} onPatch={handlePatch} disabled={disabled || !!step.stepTemplateId} />
      )}
      {displayStep.type === 'export' && (
        <ExportStepConfig step={displayStep as ExportStep} onPatch={handlePatch} disabled={disabled || !!step.stepTemplateId} />
      )}
      {step.type === 'branch' && (
        <BranchStepConfig
          step={step}
          path={path}
          rootSteps={rootSteps}
          prompts={prompts}
          checklists={checklists}
          stepTemplates={stepTemplates}
          onAddStepTemplate={onAddStepTemplate}
          onRemoveStepTemplate={onRemoveStepTemplate}
          onPatch={handlePatch}
          onChange={onChange}
          disabled={disabled || !!step.stepTemplateId}
        />
      )}

        <BufferedTextarea
          label="Instruction / hint (optional)"
          description="Use **KEY** for data substitution and [[text]] for click-to-copy fragments."
          placeholder="Shown in Process for this step"
          autosize
          minRows={2}
          mt="xs"
          value={displayStep.note ?? ''}
          onCommit={(v) => handlePatch({ note: v.trim() || undefined })}
          disabled={disabled || !!step.stepTemplateId}
        />

        <BufferedTextInput
          label="Result key (optional)"
          description="If set, a result field is shown on Process and saved as project.data[KEY] for reuse in later steps."
          placeholder="e.g. STEP1_RESULT"
          mt="xs"
          value={displayStep.resultKey ?? ''}
          onCommit={(v) => handlePatch({ resultKey: v.trim() || undefined })}
          disabled={disabled || !!step.stepTemplateId}
        />
      </div>

      <Modal opened={saveModalOpen} onClose={() => setSaveModalOpen(false)} title={step.stepTemplateId ? 'Update template' : 'Save as template'}>
        <Stack>
          {step.stepTemplateId && (
            <Text size="sm" c="dimmed">
              This step is linked to a template. Changes will be saved to the template.
            </Text>
          )}
          <TextInput
            label="Template name"
            placeholder="e.g. Common setup step"
            value={templateName}
            onChange={(e) => setTemplateName(e.currentTarget.value)}
            autoFocus
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setSaveModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveAsTemplate} disabled={!templateName.trim()}>
              {step.stepTemplateId ? 'Update' : 'Save'}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  )
}

export function PromptStepConfig({
  step,
  prompts,
  onPatch,
  disabled = false,
}: {
  step: PromptStep
  prompts: Prompt[]
  onPatch: (p: Partial<PromptStep>) => void
  disabled?: boolean
}) {
  const hfModels = useAppStore((s) => s.aiConfig.huggingfaceModels)
  const modelOptions = huggingFaceModelOptions(hfModels)

  return (
    <Stack gap="xs">
      <Select
        label="Prompt"
        placeholder="Choose prompt"
        data={prompts.map((p) => ({ value: p.id, label: p.title || 'Untitled' }))}
        value={step.promptId}
        onChange={(v) => onPatch({ promptId: v })}
        clearable
        disabled={disabled}
      />
      <Select
        label="AI model"
        description={
          modelOptions.length
            ? 'Required for auto-generate on Process'
            : 'Add models in Settings → AI'
        }
        placeholder="Select model"
        data={modelOptions}
        value={step.aiModelId ?? null}
        onChange={(v) => onPatch({ aiModelId: v })}
        clearable
        disabled={disabled || modelOptions.length === 0}
      />
    </Stack>
  )
}

export function InstructionStepConfig({
  step,
  onPatch,
  disabled = false,
}: {
  step: InstructionStep
  onPatch: (p: Partial<InstructionStep>) => void
  disabled?: boolean
}) {
  return (
    <BufferedTextarea
      label="Instruction"
      description="Use **KEY** for data substitution and [[text]] for click-to-copy fragments."
      placeholder="Describe what to do at this step…"
      autosize
      minRows={3}
      value={step.content}
      onCommit={(v) => onPatch({ content: v })}
      disabled={disabled}
    />
  )
}

export function DataFormStepConfig({
  step,
  onPatch,
  disabled = false,
}: {
  step: DataFormStep
  onPatch: (p: Partial<DataFormStep>) => void
  disabled?: boolean
}) {
  const updateField = (id: string, patch: Partial<DataFormField>) => {
    onPatch({ fields: step.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) })
  }
  const removeField = (id: string) => {
    onPatch({ fields: step.fields.filter((f) => f.id !== id) })
  }
  const moveField = (id: string, dir: -1 | 1) => {
    const idx = step.fields.findIndex((f) => f.id === id)
    const ni = idx + dir
    if (idx < 0 || ni < 0 || ni >= step.fields.length) return
    const next = [...step.fields]
    const tmp = next[idx]
    next[idx] = next[ni]
    next[ni] = tmp
    onPatch({ fields: next })
  }
  const addField = () => {
    onPatch({
      fields: [
        ...step.fields,
        {
          id: crypto.randomUUID(),
          label: 'New field',
          key: 'KEY',
          type: 'text',
        },
      ],
    })
  }

  return (
    <Stack gap={6}>
      {step.fields.map((f) => (
        <div
          key={f.id}
          style={{
            display: 'grid',
            gridTemplateColumns: '240px 180px 140px minmax(140px, 1fr) 80px auto',
            gap: 6,
            alignItems: 'end',
            width: '100%',
          }}
        >
          <BufferedTextInput
            label="Label"
            value={f.label}
            onCommit={(v) => updateField(f.id, { label: v })}
            disabled={disabled}
          />
          <BufferedTextInput
            label="Key"
            value={f.key}
            onCommit={(v) => updateField(f.id, { key: v })}
            disabled={disabled}
          />
          <Select
            label="Type"
            data={[
              { value: 'text', label: 'Text' },
              { value: 'textarea', label: 'Textarea' },
              { value: 'password', label: 'Password' },
              { value: 'login', label: 'Login' },
              { value: 'country', label: 'Country' },
              { value: 'proxy', label: 'Proxy' },
            ]}
            value={f.type}
            onChange={(v) => v && updateField(f.id, { type: v as DataFormField['type'] })}
            disabled={disabled}
          />
          <BufferedTextInput
            label="Hint"
            placeholder="Shown in Process"
            title="Supports **KEY** and [[text]]."
            value={f.note ?? ''}
            onCommit={(v) => updateField(f.id, { note: v.trim() || undefined })}
            styles={{ root: { minWidth: 0 } }}
            disabled={disabled}
          />
          {f.type === 'login' ? (
            <BufferedTextInput
              label="Max"
              type="number"
              min={1}
              placeholder="—"
              value={f.maxLength ? String(f.maxLength) : ''}
              onCommit={(v) => {
                const n = parseInt(v, 10)
                updateField(f.id, { maxLength: Number.isFinite(n) && n > 0 ? n : undefined })
              }}
              disabled={disabled}
            />
          ) : (
            <div />
          )}
          {!disabled && (
            <Group gap={4} wrap="nowrap" pb={2}>
              <Tooltip label="Move up">
                <ActionIcon
                  variant="subtle"
                  size="sm"
                  onClick={() => moveField(f.id, -1)}
                >
                  <IconArrowUp size={14} />
                </ActionIcon>
              </Tooltip>
              <Tooltip label="Move down">
                <ActionIcon
                  variant="subtle"
                  size="sm"
                  onClick={() => moveField(f.id, 1)}
                >
                  <IconArrowDown size={14} />
                </ActionIcon>
              </Tooltip>
              <ActionIcon variant="subtle" color="red" onClick={() => removeField(f.id)}>
                <IconTrash size={14} />
              </ActionIcon>
            </Group>
          )}
        </div>
      ))}
      {!disabled && <Button variant="subtle" leftSection={<IconPlus size={12} />} onClick={addField}>
        Add field
      </Button>}
    </Stack>
  )
}

export function ExportStepConfig({
  step,
  onPatch,
  disabled = false,
}: {
  step: ExportStep
  onPatch: (p: Partial<ExportStep>) => void
  disabled?: boolean
}) {
  const named = useAppStore((s) => s.cursorBuildRules.templates)
  const siteTypes = useAppStore((s) => s.siteTypes)

  const options = named.map((template) => {
    const siteType = siteTypes.find((s) => s.id === template.siteTypeId)?.name
    return {
      value: template.id,
      label: siteType ? `${template.name} · ${siteType}` : template.name,
    }
  })
  if (step.templateId && !options.some((o) => o.value === step.templateId)) {
    options.push({ value: step.templateId, label: step.templateId })
  }

  return (
    <Select
      label="Template"
      description="Build-rules template from Settings → Cursor build."
      data={options}
      value={step.templateId ?? null}
      onChange={(v) => onPatch({ templateId: v })}
      placeholder="Choose template"
      disabled={disabled || options.length === 0}
      mt="xs"
    />
  )
}

export function ChecklistStepConfig({
  step,
  checklists,
  onPatch,
  disabled = false,
}: {
  step: ChecklistStep
  checklists: ChecklistTemplate[]
  onPatch: (p: Partial<ChecklistStep>) => void
  disabled?: boolean
}) {
  return (
    <Select
      label="Checklist template"
      placeholder="Choose template"
      data={checklists.map((c) => ({ value: c.id, label: c.name }))}
      value={step.templateId}
      onChange={(v) => onPatch({ templateId: v })}
      clearable
      disabled={disabled}
    />
  )
}

export function BranchStepConfig({
  step,
  path,
  rootSteps,
  prompts,
  checklists,
  stepTemplates,
  onAddStepTemplate,
  onRemoveStepTemplate,
  onPatch,
  onChange,
  disabled = false,
}: {
  step: BranchStep
  path: StepPath
  rootSteps: ProcessStep[]
  prompts: Prompt[]
  checklists: ChecklistTemplate[]
  stepTemplates: StepTemplate[]
  onAddStepTemplate: (name: string, step: ProcessStep) => Promise<StepTemplate>
  onRemoveStepTemplate: (id: string) => Promise<void>
  onPatch: (p: Partial<BranchStep>) => void
  onChange: (next: ProcessStep[]) => void
  disabled?: boolean
}) {
  const [activeOpt, setActiveOpt] = useState<string>(step.options[0]?.id ?? '')
  const active = step.options.find((o) => o.id === activeOpt) ?? step.options[0]

  return (
    <Stack gap={8}>
      <BufferedTextInput
        label="Data key"
        description="Stored in project.data when an option is selected"
        value={step.dataKey}
        onCommit={(v) => onPatch({ dataKey: v })}
        w={220}
        disabled={disabled}
      />

      <Group gap={6}>
        {step.options.map((o) => (
          <Button
            key={o.id}
            size="xs"
            variant={active?.id === o.id ? 'filled' : 'light'}
            onClick={() => setActiveOpt(o.id)}
          >
            {o.label}
          </Button>
        ))}
        {!disabled && (
          <ActionIcon
            size="sm"
            variant="light"
            onClick={() => onChange(addBranchOption(rootSteps, path, step.id))}
          >
            <IconPlus size={14} />
          </ActionIcon>
        )}
      </Group>

      {active && (
        <Stack gap={8}>
          <Group gap={6} wrap="wrap">
            <BufferedTextInput
              label="Option label"
              value={active.label}
              onCommit={(v) =>
                onChange(
                  updateBranchOption(rootSteps, path, step.id, active.id, { label: v }),
                )
              }
              style={{ flex: 1 }}
              disabled={disabled}
            />
            <BufferedTextInput
              label="Stored value"
              value={active.value}
              onCommit={(v) =>
                onChange(
                  updateBranchOption(rootSteps, path, step.id, active.id, { value: v }),
                )
              }
              w={160}
              disabled={disabled}
            />
            {step.options.length > 1 && !disabled && (
              <ActionIcon
                color="red"
                variant="subtle"
                mt={20}
                onClick={() => {
                  onChange(removeBranchOption(rootSteps, path, step.id, active.id))
                  setActiveOpt(step.options.find((o) => o.id !== active.id)?.id ?? '')
                }}
              >
                <IconTrash size={14} />
              </ActionIcon>
            )}
          </Group>

          <Text size="xs" c="dimmed">
            Sub-steps for option "{active.label}":
          </Text>
          <div
            style={{
              borderLeft: '2px solid var(--accent-soft)',
              paddingLeft: 12,
              marginLeft: 4,
            }}
          >
            <StepList
              steps={active.steps}
              path={[...path, step.id, { optionId: active.id }]}
              rootSteps={rootSteps}
              prompts={prompts}
              checklists={checklists}
              stepTemplates={stepTemplates}
              onAddStepTemplate={onAddStepTemplate}
              onRemoveStepTemplate={onRemoveStepTemplate}
              onChange={onChange}
              disabled={disabled}
            />
          </div>
        </Stack>
      )}
    </Stack>
  )
}
