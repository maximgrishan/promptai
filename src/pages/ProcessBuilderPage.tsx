import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Modal,
  Select,
  Stack,
  Tabs,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import { useAppStore } from '../store/useAppStore'
import layout from '../components/PageLayout.module.css'
import { StepEditor, StepList, PromptStepConfig, InstructionStepConfig, DataFormStepConfig, ChecklistStepConfig } from '../components/StepEditor'
import { BufferedTextInput, BufferedTextarea } from '../components/BufferedInput'
import { notifications } from '@mantine/notifications'
import type { ProcessStep, StepTemplate, StepType } from '../types/domain'

export function ProcessBuilderPage() {
  const navigate = useNavigate()
  const { processId } = useParams()
  const processes = useAppStore((s) => s.processes)
  const siteTypes = useAppStore((s) => s.siteTypes)
  const prompts = useAppStore((s) => s.prompts)
  const checklists = useAppStore((s) => s.checklists)
  const stepTemplates = useAppStore((s) => s.stepTemplates)
  const addProcess = useAppStore((s) => s.addProcess)
  const updateProcess = useAppStore((s) => s.updateProcess)
  const updateProcessSteps = useAppStore((s) => s.updateProcessSteps)
  const removeProcess = useAppStore((s) => s.removeProcess)
  const addStepTemplate = useAppStore((s) => s.addStepTemplate)
  const removeStepTemplate = useAppStore((s) => s.removeStepTemplate)
  const updateStepTemplate = useAppStore((s) => s.updateStepTemplate)

  const selected = processes.find((p) => p.id === processId) ?? null
  const [panelTab, setPanelTab] = useState<'templates' | 'step-templates'>('templates')
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null)
  const [createStepTemplateOpen, setCreateStepTemplateOpen] = useState(false)

  useEffect(() => {
    if (panelTab === 'step-templates' && selectedTemplate && !stepTemplates.find((t) => t.id === selectedTemplate)) {
      setSelectedTemplate(null)
    }
  }, [stepTemplates, selectedTemplate, panelTab])

  const handleAdd = async () => {
    const created = await addProcess({
      name: 'New process',
      siteTypeId: null,
      steps: [],
    })
    navigate(`/process-builder/${created.id}`)
  }

  return (
    <>
      <div className={layout.pageHeader}>
        <div>
          <h2 className={layout.pageTitle}>Process Builder</h2>
          <div className={layout.pageSubtitle}>
            Design reusable timelines bound to a site type. Branch steps allow conditional flows.
          </div>
        </div>
      </div>

      <div className={layout.split}>
        <div className={layout.panel}>
          <Tabs value={panelTab} onChange={(v) => setPanelTab((v as 'templates' | 'step-templates') ?? 'templates')}>
            <Tabs.List>
              <Tabs.Tab value="templates">Templates</Tabs.Tab>
              <Tabs.Tab value="step-templates">Step Templates</Tabs.Tab>
            </Tabs.List>
          </Tabs>

          {panelTab === 'templates' && (
            <>
              <div className={layout.panelHeader} style={{ marginTop: 12 }}>
                <span className={layout.panelTitle}>Process Templates</span>
                <ActionIcon onClick={handleAdd} variant="light">
                  <IconPlus size={16} />
                </ActionIcon>
              </div>
              <div className={layout.panelScroll}>
                <Stack gap={4}>
                  {processes.length === 0 && (
                    <Text c="dimmed" size="sm" px="xs">
                      No process templates yet.
                    </Text>
                  )}
                  {processes.map((p) => {
                    const st = siteTypes.find((s) => s.id === p.siteTypeId)
                    return (
                      <button
                        key={p.id}
                        type="button"
                        className={`${layout.itemRow} ${
                          selected?.id === p.id ? layout.itemRowActive : ''
                        }`}
                        onClick={() => navigate(`/process-builder/${p.id}`)}
                      >
                        <div className={layout.itemMain}>
                          <div className={layout.itemTitle}>{p.name}</div>
                          <div className={layout.itemMeta}>
                            {st?.name ?? 'Any site type'} · {countSteps(p.steps)} steps
                          </div>
                        </div>
                      </button>
                    )
                  })}
                </Stack>
              </div>
            </>
          )}

          {panelTab === 'step-templates' && (
            <>
              <div className={layout.panelHeader} style={{ marginTop: 12 }}>
                <span className={layout.panelTitle}>Saved Steps</span>
                <ActionIcon onClick={() => setCreateStepTemplateOpen(true)} variant="light">
                  <IconPlus size={16} />
                </ActionIcon>
              </div>
              <div className={layout.panelScroll}>
                <Stack gap={4}>
                  {stepTemplates.length === 0 && (
                    <Text c="dimmed" size="sm" px="xs">
                      No step templates yet. Save a step to create one.
                    </Text>
                  )}
                  {stepTemplates.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`${layout.itemRow} ${
                        selectedTemplate === t.id ? layout.itemRowActive : ''
                      }`}
                      onClick={() => setSelectedTemplate(t.id)}
                    >
                      <div className={layout.itemMain}>
                        <div className={layout.itemTitle}>{t.name}</div>
                      </div>
                    </button>
                  ))}
                </Stack>
              </div>
            </>
          )}
        </div>

        <div className={layout.panel}>
          {panelTab === 'templates' ? (
            selected ? (
              <ProcessDetail
                key={selected.id}
                selected={selected}
                siteTypes={siteTypes}
                prompts={prompts}
                checklists={checklists}
                stepTemplates={stepTemplates}
                updateProcess={updateProcess}
                updateProcessSteps={updateProcessSteps}
                removeProcess={removeProcess}
                addStepTemplate={addStepTemplate}
                removeStepTemplate={removeStepTemplate}
                onDeleted={() => navigate('/process-builder')}
              />
            ) : (
              <div className={layout.emptyState}>
                <Stack align="center" gap="xs">
                  <Text>Select or create a process template.</Text>
                  <Button leftSection={<IconPlus size={16} />} onClick={handleAdd}>
                    New process
                  </Button>
                </Stack>
              </div>
            )
          ) : (
            selectedTemplate && stepTemplates.find((t) => t.id === selectedTemplate) ? (
              <StepTemplateDetail
                key={selectedTemplate}
                template={stepTemplates.find((t) => t.id === selectedTemplate)!}
                onUpdate={updateStepTemplate}
                onDelete={removeStepTemplate}
                prompts={prompts}
                checklists={checklists}
              />
            ) : (
              <div className={layout.emptyState}>
                <Stack align="center" gap="xs">
                  <Text>Select a step template to view and edit.</Text>
                </Stack>
              </div>
            )
          )}
        </div>
      </div>

      <Modal opened={createStepTemplateOpen} onClose={() => setCreateStepTemplateOpen(false)} title="Create Step Template" centered>
        <Stack>
          <Text size="sm" c="dimmed">
            Select a step type to create a new template:
          </Text>
          <Stack gap={6}>
            {(['prompt', 'instruction', 'data_form', 'checklist', 'branch'] as const).map((type) => (
              <Button
                key={type}
                variant="light"
                onClick={async () => {
                  const emptyStep = {
                    id: crypto.randomUUID(),
                    type,
                    title: `New ${type} step`,
                    ...(type === 'prompt' && { promptId: null }),
                    ...(type === 'instruction' && { content: '' }),
                    ...(type === 'data_form' && { fields: [] }),
                    ...(type === 'checklist' && { templateId: null }),
                    ...(type === 'branch' && {
                      dataKey: '',
                      options: [
                        {
                          id: crypto.randomUUID(),
                          label: 'Option 1',
                          value: 'option_1',
                          steps: [],
                        },
                      ],
                    }),
                  } as ProcessStep
                  const created = await addStepTemplate(`New ${type} template`, emptyStep)
                  setSelectedTemplate(created.id)
                  setCreateStepTemplateOpen(false)
                }}
              >
                {type.charAt(0).toUpperCase() + type.slice(1).replace('_', ' ')}
              </Button>
            ))}
          </Stack>
        </Stack>
      </Modal>
    </>
  )
}

type ProcessDetailProps = {
  selected: ReturnType<typeof useAppStore.getState>['processes'][number]
  siteTypes: ReturnType<typeof useAppStore.getState>['siteTypes']
  prompts: ReturnType<typeof useAppStore.getState>['prompts']
  checklists: ReturnType<typeof useAppStore.getState>['checklists']
  stepTemplates: ReturnType<typeof useAppStore.getState>['stepTemplates']
  updateProcess: ReturnType<typeof useAppStore.getState>['updateProcess']
  updateProcessSteps: ReturnType<typeof useAppStore.getState>['updateProcessSteps']
  removeProcess: ReturnType<typeof useAppStore.getState>['removeProcess']
  addStepTemplate: ReturnType<typeof useAppStore.getState>['addStepTemplate']
  removeStepTemplate: ReturnType<typeof useAppStore.getState>['removeStepTemplate']
  onDeleted: () => void
}

function ProcessDetail({
  selected,
  siteTypes,
  prompts,
  checklists,
  stepTemplates,
  updateProcess,
  updateProcessSteps,
  removeProcess,
  addStepTemplate,
  removeStepTemplate,
  onDeleted,
}: ProcessDetailProps) {
  const [name, setName] = useState(selected.name)

  useEffect(() => {
    setName(selected.name)
  }, [selected.id, selected.name])

  const dirty = name !== selected.name

  const handleSave = async () => {
    if (!dirty) return
    try {
      await updateProcess(selected.id, { name })
    } catch (e: any) {
      notifications.show({ color: 'red', message: e?.message ?? 'Save failed' })
    }
  }

  return (
    <Stack style={{ height: '100%', overflow: 'hidden' }}>
      <Group>
        <TextInput
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleSave()
          }}
          size="md"
          style={{ flex: 1 }}
        />
        <Button onClick={handleSave} disabled={!dirty}>
          Save
        </Button>
        <Select
          placeholder="Site type"
          data={[
            { value: '', label: 'Any' },
            ...siteTypes.map((s) => ({ value: s.id, label: s.name })),
          ]}
          value={selected.siteTypeId ?? ''}
          onChange={(v) => void updateProcess(selected.id, { siteTypeId: v || null })}
          w={200}
        />
        <ActionIcon
          color="red"
          variant="light"
          onClick={async () => {
            if (confirm(`Delete process "${selected.name}"?`)) {
              await removeProcess(selected.id)
              onDeleted()
            }
          }}
        >
          <IconTrash size={16} />
        </ActionIcon>
      </Group>

      <Title order={5} mt="xs">
        Timeline
      </Title>

      <div style={{ flex: 1, overflow: 'auto' }}>
        <StepEditor
          steps={selected.steps}
          prompts={prompts}
          checklists={checklists}
          stepTemplates={stepTemplates}
          onAddStepTemplate={addStepTemplate}
          onRemoveStepTemplate={removeStepTemplate}
          onChange={(next) => {
            void updateProcessSteps(selected.id, next).catch((e) =>
              notifications.show({ color: 'red', message: e?.message ?? 'Save failed' }),
            )
          }}
        />
      </div>
    </Stack>
  )
}

function BranchOptionsEditor({
  options,
  onUpdateOptions,
  prompts,
  checklists,
}: {
  options: any[]
  onUpdateOptions: (options: any[]) => void
  prompts: any[]
  checklists: any[]
}) {
  const [activeOptId, setActiveOptId] = useState<string>(options[0]?.id ?? '')
  const activeOpt = options.find((o) => o.id === activeOptId) ?? options[0]

  const updateOption = (id: string, patch: any) => {
    onUpdateOptions(options.map((o) => (o.id === id ? { ...o, ...patch } : o)))
  }

  const addOption = () => {
    onUpdateOptions([
      ...options,
      {
        id: crypto.randomUUID(),
        label: 'New option',
        value: 'new_option',
        steps: [],
      },
    ])
  }

  const removeOption = (id: string) => {
    onUpdateOptions(options.filter((o) => o.id !== id))
    if (activeOptId === id) {
      setActiveOptId(options.find((o) => o.id !== id)?.id ?? '')
    }
  }

  return (
    <Stack gap={8}>
      <Group gap={6}>
        {options.map((o) => (
          <Button
            key={o.id}
            size="xs"
            variant={activeOpt?.id === o.id ? 'filled' : 'light'}
            onClick={() => setActiveOptId(o.id)}
          >
            {o.label}
          </Button>
        ))}
        <ActionIcon size="sm" variant="light" onClick={addOption}>
          <IconPlus size={14} />
        </ActionIcon>
      </Group>

      {activeOpt && (
        <Stack gap={8}>
          <Group gap={6} wrap="wrap">
            <TextInput
              label="Option label"
              size="xs"
              value={activeOpt.label}
              onChange={(e) => updateOption(activeOpt.id, { label: e.currentTarget.value })}
              style={{ flex: 1 }}
            />
            <TextInput
              label="Stored value"
              size="xs"
              value={activeOpt.value}
              onChange={(e) => updateOption(activeOpt.id, { value: e.currentTarget.value })}
              style={{ flex: 1 }}
            />
            {options.length > 1 && (
              <ActionIcon
                color="red"
                variant="subtle"
                onClick={() => removeOption(activeOpt.id)}
                style={{ marginTop: 20 }}
              >
                <IconTrash size={14} />
              </ActionIcon>
            )}
          </Group>

          <Text size="xs" c="dimmed">
            Sub-steps for option "{activeOpt.label}":
          </Text>
          <div style={{ paddingLeft: 12, borderLeft: '2px solid var(--mantine-color-gray-3)' }}>
            <StepList
              steps={activeOpt.steps ?? []}
              path={[]}
              rootSteps={activeOpt.steps ?? []}
              prompts={prompts}
              checklists={checklists}
              stepTemplates={[]}
              onAddStepTemplate={async () => ({ id: '', name: '', step: {} as any, createdAt: new Date().toISOString() })}
              onRemoveStepTemplate={async () => {}}
              onChange={(next) => updateOption(activeOpt.id, { steps: next })}
            />
          </div>
        </Stack>
      )}
    </Stack>
  )
}

function StepTemplateDetail({
  template,
  onUpdate,
  onDelete,
  prompts = [],
  checklists = [],
}: {
  template: ReturnType<typeof useAppStore.getState>['stepTemplates'][number]
  onUpdate: (id: string, patch: any) => Promise<void>
  onDelete: (id: string) => Promise<void>
  prompts?: ReturnType<typeof useAppStore.getState>['prompts']
  checklists?: ReturnType<typeof useAppStore.getState>['checklists']
}) {
  const [name, setName] = useState(template.name)
  const [step, setStep] = useState<ProcessStep>(() => {
    const s = template.step
    if (s.type === 'branch' && !(s as any).options) {
      return { ...s, options: [] } as ProcessStep
    }
    return s
  })

  useEffect(() => {
    setName(template.name)
    let s = template.step
    if (s.type === 'branch' && !(s as any).options) {
      s = { ...s, options: [] } as ProcessStep
    }
    setStep(s)
  }, [template.id])

  const dirty = name !== template.name || JSON.stringify(step) !== JSON.stringify(template.step)

  const handleSave = async () => {
    if (!dirty) return
    try {
      await onUpdate(template.id, { name, step })
      notifications.show({ color: 'green', message: 'Template updated' })
    } catch (e: any) {
      notifications.show({ color: 'red', message: e?.message ?? 'Save failed' })
    }
  }

  const handleDelete = async () => {
    if (confirm(`Delete template "${template.name}"? Steps using this template will be unlinked but not deleted.`)) {
      try {
        await onDelete(template.id)
        notifications.show({ color: 'green', message: 'Template deleted and unlinked from all steps' })
      } catch (e: any) {
        notifications.show({ color: 'red', message: e?.message ?? 'Delete failed' })
      }
    }
  }

  const handleStepPatch = (patch: Partial<ProcessStep>) => {
    setStep((prev) => ({ ...prev, ...patch } as ProcessStep))
  }

  return (
    <Stack style={{ height: '100%', overflow: 'hidden' }}>
      <Group>
        <TextInput
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void handleSave()
          }}
          size="md"
          style={{ flex: 1 }}
          placeholder="Template name"
        />
        <Button onClick={handleSave} disabled={!dirty}>
          Save
        </Button>
        <ActionIcon color="red" variant="light" onClick={handleDelete}>
          <IconTrash size={16} />
        </ActionIcon>
      </Group>

      <Title order={5} mt="xs">
        Step Details
      </Title>

      <div style={{ flex: 1, overflow: 'auto' }}>
        <Stack gap={12}>
          <div>
            <Text size="sm" fw={500} mb={4}>
              Type
            </Text>
            <Badge>{step.type}</Badge>
          </div>

          <BufferedTextInput
            label="Title"
            size="xs"
            value={step.title}
            onCommit={(v) => handleStepPatch({ title: v })}
          />

          {step.type === 'prompt' && (
            <PromptStepConfig step={step as any} prompts={prompts} onPatch={handleStepPatch} />
          )}
          {step.type === 'instruction' && (
            <InstructionStepConfig step={step as any} onPatch={handleStepPatch} />
          )}
          {step.type === 'data_form' && (
            <DataFormStepConfig step={step as any} onPatch={handleStepPatch} />
          )}
          {step.type === 'checklist' && (
            <ChecklistStepConfig step={step as any} checklists={checklists} onPatch={handleStepPatch} />
          )}
          {step.type === 'branch' && (
            <Stack gap={8}>
              <BufferedTextInput
                label="Data key"
                description="Stored in project.data when an option is selected"
                size="xs"
                value={(step as any).dataKey ?? ''}
                onCommit={(v) => handleStepPatch({ dataKey: v })}
              />
              <BranchOptionsEditor
                options={(step as any).options ?? []}
                onUpdateOptions={(updated) => handleStepPatch({ options: updated })}
                prompts={prompts}
                checklists={checklists}
              />
            </Stack>
          )}

          <BufferedTextarea
            label="Instruction / hint (optional)"
            description="Use **KEY** for data substitution and [[text]] for click-to-copy fragments."
            placeholder="Shown in Process for this step"
            autosize
            minRows={2}
            size="xs"
            value={step.note ?? ''}
            onCommit={(v) => handleStepPatch({ note: v.trim() || undefined })}
          />

          <BufferedTextInput
            label="Result key (optional)"
            description="If set, a result field is shown on Process and saved as project.data[KEY] for reuse in later steps."
            placeholder="e.g. STEP1_RESULT"
            size="xs"
            value={step.resultKey ?? ''}
            onCommit={(v) => handleStepPatch({ resultKey: v.trim() || undefined })}
          />
        </Stack>
      </div>
    </Stack>
  )
}

function countSteps(steps: ProcessStep[]): number {
  let n = steps.length
  for (const s of steps) {
    if (s.type === 'branch') {
      for (const o of s.options) n += countSteps(o.steps)
    }
  }
  return n
}
