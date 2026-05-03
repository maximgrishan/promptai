import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Menu,
  Select,
  Stack,
  Text,
  Tooltip,
} from '@mantine/core'
import { BufferedTextInput, BufferedTextarea } from './BufferedInput'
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
} from '@tabler/icons-react'
import { useState } from 'react'
import type {
  BranchStep,
  ChecklistStep,
  ChecklistTemplate,
  DataFormField,
  DataFormStep,
  InstructionStep,
  ProcessStep,
  Prompt,
  PromptStep,
  StepType,
} from '../types/domain'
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
  onChange: (next: ProcessStep[]) => void
}

const stepTypeMeta: Record<StepType, { label: string; icon: any }> = {
  prompt: { label: 'Prompt', icon: IconSparkles },
  instruction: { label: 'Instruction', icon: IconAlignLeft },
  data_form: { label: 'Data form', icon: IconForms },
  checklist: { label: 'Checklist', icon: IconClipboardCheck },
  branch: { label: 'Branch (choice)', icon: IconStack2 },
}

export function StepEditor({ steps, prompts, checklists, onChange }: Props) {
  return (
    <StepList
      steps={steps}
      path={[]}
      prompts={prompts}
      checklists={checklists}
      onChange={onChange}
      rootSteps={steps}
    />
  )
}

interface ListProps extends Props {
  path: StepPath
  rootSteps: ProcessStep[]
}

function StepList({ steps, path, prompts, checklists, onChange, rootSteps }: ListProps) {
  const handleAdd = (type: StepType) => {
    onChange(addStep(rootSteps, path, newStep(type)))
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
          onChange={onChange}
        />
      ))}

      <Menu position="bottom-start">
        <Menu.Target>
          <Button
            variant="light"
            leftSection={<IconPlus size={14} />}
            rightSection={<IconChevronDown size={14} />}
            size="xs"
          >
            Add step
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          {(Object.keys(stepTypeMeta) as StepType[]).map((t) => {
            const Icon = stepTypeMeta[t].icon
            return (
              <Menu.Item key={t} leftSection={<Icon size={14} />} onClick={() => handleAdd(t)}>
                {stepTypeMeta[t].label}
              </Menu.Item>
            )
          })}
        </Menu.Dropdown>
      </Menu>
    </Stack>
  )
}

function StepCard({
  step,
  path,
  rootSteps,
  prompts,
  checklists,
  onChange,
}: {
  step: ProcessStep
  path: StepPath
  rootSteps: ProcessStep[]
  prompts: Prompt[]
  checklists: ChecklistTemplate[]
  onChange: (next: ProcessStep[]) => void
}) {
  const Icon = stepTypeMeta[step.type].icon

  const handlePatch = (patch: Partial<ProcessStep>) => {
    onChange(updateStep(rootSteps, path, step.id, patch))
  }

  return (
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
          size="xs"
          value={step.title}
          onCommit={(v) => handlePatch({ title: v })}
          style={{ flex: 1 }}
        />
        <Tooltip label="Move up">
          <ActionIcon
            variant="subtle"
            size="sm"
            onClick={() => onChange(moveStep(rootSteps, path, step.id, -1))}
          >
            <IconArrowUp size={14} />
          </ActionIcon>
        </Tooltip>
        <Tooltip label="Move down">
          <ActionIcon
            variant="subtle"
            size="sm"
            onClick={() => onChange(moveStep(rootSteps, path, step.id, 1))}
          >
            <IconArrowDown size={14} />
          </ActionIcon>
        </Tooltip>
        <ActionIcon
          variant="subtle"
          color="red"
          size="sm"
          onClick={() => onChange(removeStep(rootSteps, path, step.id))}
        >
          <IconTrash size={14} />
        </ActionIcon>
      </Group>

      {step.type === 'prompt' && (
        <PromptStepConfig step={step} prompts={prompts} onPatch={handlePatch} />
      )}
      {step.type === 'instruction' && (
        <InstructionStepConfig step={step} onPatch={handlePatch} />
      )}
      {step.type === 'data_form' && (
        <DataFormStepConfig step={step} onPatch={handlePatch} />
      )}
      {step.type === 'checklist' && (
        <ChecklistStepConfig step={step} checklists={checklists} onPatch={handlePatch} />
      )}
      {step.type === 'branch' && (
        <BranchStepConfig
          step={step}
          path={path}
          rootSteps={rootSteps}
          prompts={prompts}
          checklists={checklists}
          onPatch={handlePatch}
          onChange={onChange}
        />
      )}

      <BufferedTextarea
        label="Instruction / hint (optional)"
        description="Use **KEY** for data substitution and [[text]] for click-to-copy fragments."
        placeholder="Shown in Process for this step"
        autosize
        minRows={2}
        size="xs"
        mt="xs"
        value={step.note ?? ''}
        onCommit={(v) => handlePatch({ note: v.trim() || undefined })}
      />

      <BufferedTextInput
        label="Result key (optional)"
        description="If set, a result field is shown on Process and saved as project.data[KEY] for reuse in later steps."
        placeholder="e.g. STEP1_RESULT"
        size="xs"
        mt="xs"
        value={step.resultKey ?? ''}
        onCommit={(v) => handlePatch({ resultKey: v.trim() || undefined })}
      />
    </div>
  )
}

function PromptStepConfig({
  step,
  prompts,
  onPatch,
}: {
  step: PromptStep
  prompts: Prompt[]
  onPatch: (p: Partial<PromptStep>) => void
}) {
  return (
    <Select
      label="Prompt"
      placeholder="Choose prompt"
      data={prompts.map((p) => ({ value: p.id, label: p.title || 'Untitled' }))}
      value={step.promptId}
      onChange={(v) => onPatch({ promptId: v })}
      clearable
      size="xs"
    />
  )
}

function InstructionStepConfig({
  step,
  onPatch,
}: {
  step: InstructionStep
  onPatch: (p: Partial<InstructionStep>) => void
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
      size="xs"
    />
  )
}

function DataFormStepConfig({
  step,
  onPatch,
}: {
  step: DataFormStep
  onPatch: (p: Partial<DataFormStep>) => void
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
        <Group key={f.id} gap={6} align="flex-end">
          <BufferedTextInput
            label="Label"
            size="xs"
            value={f.label}
            onCommit={(v) => updateField(f.id, { label: v })}
            style={{ flex: 1 }}
          />
          <BufferedTextInput
            label="Key"
            size="xs"
            value={f.key}
            onCommit={(v) => updateField(f.id, { key: v })}
            w={120}
          />
          <Select
            label="Type"
            size="xs"
            data={[
              { value: 'text', label: 'Text' },
              { value: 'textarea', label: 'Textarea' },
              { value: 'password', label: 'Password' },
              { value: 'country', label: 'Country' },
            ]}
            value={f.type}
            onChange={(v) => v && updateField(f.id, { type: v as DataFormField['type'] })}
            w={120}
          />
          <BufferedTextInput
            label="Hint"
            size="xs"
            placeholder="Shown in Process"
            description="Supports **KEY** and [[text]]."
            value={f.note ?? ''}
            onCommit={(v) => updateField(f.id, { note: v.trim() || undefined })}
            style={{ flex: 1 }}
          />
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
      ))}
      <Button variant="subtle" size="xs" leftSection={<IconPlus size={12} />} onClick={addField}>
        Add field
      </Button>
    </Stack>
  )
}

function ChecklistStepConfig({
  step,
  checklists,
  onPatch,
}: {
  step: ChecklistStep
  checklists: ChecklistTemplate[]
  onPatch: (p: Partial<ChecklistStep>) => void
}) {
  return (
    <Select
      label="Checklist template"
      placeholder="Choose template"
      data={checklists.map((c) => ({ value: c.id, label: c.name }))}
      value={step.templateId}
      onChange={(v) => onPatch({ templateId: v })}
      clearable
      size="xs"
    />
  )
}

function BranchStepConfig({
  step,
  path,
  rootSteps,
  prompts,
  checklists,
  onPatch,
  onChange,
}: {
  step: BranchStep
  path: StepPath
  rootSteps: ProcessStep[]
  prompts: Prompt[]
  checklists: ChecklistTemplate[]
  onPatch: (p: Partial<BranchStep>) => void
  onChange: (next: ProcessStep[]) => void
}) {
  const [activeOpt, setActiveOpt] = useState<string>(step.options[0]?.id ?? '')
  const active = step.options.find((o) => o.id === activeOpt) ?? step.options[0]

  return (
    <Stack gap={8}>
      <BufferedTextInput
        label="Data key"
        description="Stored in project.data when an option is selected"
        size="xs"
        value={step.dataKey}
        onCommit={(v) => onPatch({ dataKey: v })}
        w={220}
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
        <ActionIcon
          size="sm"
          variant="light"
          onClick={() => onChange(addBranchOption(rootSteps, path, step.id))}
        >
          <IconPlus size={14} />
        </ActionIcon>
      </Group>

      {active && (
        <Stack gap={8}>
          <Group gap={6} wrap="wrap">
            <BufferedTextInput
              label="Option label"
              size="xs"
              value={active.label}
              onCommit={(v) =>
                onChange(
                  updateBranchOption(rootSteps, path, step.id, active.id, { label: v }),
                )
              }
              style={{ flex: 1 }}
            />
            <BufferedTextInput
              label="Stored value"
              size="xs"
              value={active.value}
              onCommit={(v) =>
                onChange(
                  updateBranchOption(rootSteps, path, step.id, active.id, { value: v }),
                )
              }
              w={160}
            />
            {step.options.length > 1 && (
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
              onChange={onChange}
            />
          </div>
        </Stack>
      )}
    </Stack>
  )
}
