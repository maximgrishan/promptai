import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ActionIcon,
  Badge,
  Button,
  Checkbox,
  Group,
  Progress,
  Select,
  Stack,
  Tabs,
  Text,
  Tooltip,
  CopyButton,
} from '@mantine/core'
import {
  IconCheck,
  IconCircle,
  IconCircleCheckFilled,
  IconClipboardCheck,
  IconCopy,
  IconForms,
  IconLink,
  IconSparkles,
  IconStack2,
  IconAlignLeft,
  IconPackage,
} from '@tabler/icons-react'
import { useAppStore } from '../store/useAppStore'
import layout from '../components/PageLayout.module.css'
import {
  BufferedPasswordInput,
  BufferedTextInput,
  BufferedTextarea,
  BufferedGeneratedInput,
  BufferedLoginInput,
  MaskedInput,
} from '../components/BufferedInput'
import type {
  BranchStep,
  ChecklistStep,
  DataFormStep,
  ExportStep,
  InstructionStep,
  ProcessStep,
  Project,
  PromptStep,
  StepType,
} from '../types/domain'
import { flattenSteps } from '../lib/steps'
import { htmlToPlainText, substitutePlaceholders, maskForKey } from '../lib/placeholders'
import { StepImageAttachments } from '../components/StepImageAttachments'
import { parseImageList, resultImagesKey } from '../lib/imageAttachments'
import {
  generateChat,
  downloadProjectArchive,
  prepareProject,
  userTextMessage,
  userVisionMessage,
} from '../lib/projectApi'
import { notifications } from '@mantine/notifications'
import { generateProxy, resolveCountryCode } from '../lib/proxyGenerator'
import { pickLogin } from '../lib/loginGenerator'

const stepIcon: Record<StepType, any> = {
  prompt: IconSparkles,
  instruction: IconAlignLeft,
  data_form: IconForms,
  checklist: IconClipboardCheck,
  branch: IconStack2,
  export: IconPackage,
}

function projectChoices(progress: Project['progress']) {
  const map: Record<string, string> = {}
  for (const [stepId, entry] of Object.entries(progress)) {
    if (entry.branchChoice) map[stepId] = entry.branchChoice
  }
  return map
}

function projectProgressPct(
  project: Project,
  processes: { id: string; steps: ProcessStep[] }[],
) {
  const template = processes.find((p) => p.id === project.processTemplateId)
  if (!template) return 0
  const flat = flattenSteps(template.steps, projectChoices(project.progress))
  if (flat.length === 0) return 0
  const done = flat.filter((f) => project.progress[f.step.id]?.done).length
  return Math.round((done / flat.length) * 100)
}

function TabTypeBadge({
  label,
  pct,
  hidden,
}: {
  label: string
  pct: number
  hidden: boolean
}) {
  if (pct >= 100) {
    return (
      <Badge
        size="xs"
        variant="filled"
        color="green"
        style={{ visibility: hidden ? 'hidden' : 'visible', pointerEvents: 'none' }}
      >
        {label}
      </Badge>
    )
  }

  return (
    <Badge
      size="xs"
      variant="light"
      style={{
        visibility: hidden ? 'hidden' : 'visible',
        position: 'relative',
        overflow: 'hidden',
        pointerEvents: 'none',
        cursor: 'pointer',
      }}
    >
      <span
        aria-hidden
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: `${pct}%`,
          background: 'var(--tab-progress-fill)',
        }}
      />
      <span style={{ position: 'relative' }}>{label}</span>
    </Badge>
  )
}

export function ProcessRunnerPage() {
  const navigate = useNavigate()
  const { projectId } = useParams()
  const projects = useAppStore((s) => s.projects)
  const processes = useAppStore((s) => s.processes)
  const siteTypes = useAppStore((s) => s.siteTypes)

  const activeProjects = useMemo(
    () => projects.filter((p) => p.status === 'active'),
    [projects],
  )
  const project = projects.find((p) => p.id === projectId) ?? null
  const tabsScrollRef = useRef<HTMLDivElement>(null)
  const [tabFade, setTabFade] = useState({ left: false, right: false })

  const updateTabFade = () => {
    const el = tabsScrollRef.current
    if (!el) return
    const { scrollLeft, scrollWidth, clientWidth } = el
    setTabFade({
      left: scrollLeft > 2,
      right: scrollLeft + clientWidth < scrollWidth - 2,
    })
  }

  useEffect(() => {
    if (!projectId && activeProjects.length > 0) {
      navigate(`/process/${activeProjects[0].id}`, { replace: true })
    }
  }, [projectId, activeProjects, navigate])

  useEffect(() => {
    const el = tabsScrollRef.current
    if (!el) return
    updateTabFade()
    const ro = new ResizeObserver(updateTabFade)
    ro.observe(el)
    return () => ro.disconnect()
  }, [activeProjects.length])

  return (
    <>
      <div className={layout.pageHeader}>
        <div>
          <h2 className={layout.pageTitle}>Process</h2>
          <div className={layout.pageSubtitle}>Walk through your project timeline.</div>
        </div>
      </div>

      <Group align="center" gap="md" mb="md" wrap="nowrap" style={{ minHeight: 56 }}>
        <div
          style={{
            position: 'relative',
            flex: 1,
            minWidth: 0,
            overflow: 'hidden',
          }}
        >
          <div
            ref={tabsScrollRef}
            onScroll={updateTabFade}
            style={{
              overflowX: 'auto',
              overflowY: 'hidden',
              scrollBehavior: 'smooth',
              msOverflowStyle: 'none',
              scrollbarWidth: 'none',
            }}
            className="hide-scrollbar"
          >
            <style>{`
            .hide-scrollbar::-webkit-scrollbar {
              display: none;
            }
            .tabs-no-wrap [role="tablist"] {
              flex-wrap: nowrap !important;
              border-bottom: 1px solid var(--border-subtle) !important;
              width: max-content;
              min-width: 100%;
            }
            .tabs-no-wrap [role="tab"] {
              white-space: nowrap;
              flex-shrink: 0;
              height: 56px;
              overflow: hidden;
              border-bottom: 2px solid transparent;
            }
            .tabs-no-wrap [role="tab"]:focus,
            .tabs-no-wrap [role="tab"]:focus-visible {
              outline: none !important;
              box-shadow: none !important;
            }
            .tabs-no-wrap [role="tab"][data-active="true"] {
              border-bottom: 2px solid var(--accent) !important;
            }
          `}</style>
            <Tabs
              value={projectId ?? ''}
              onChange={(v) => v && navigate(`/process/${v}`)}
              style={{ minWidth: 'fit-content' }}
              className="tabs-no-wrap"
            >
              <Tabs.List style={{ flexWrap: 'nowrap' }}>
                {activeProjects.map((p) => {
                  const siteType = siteTypes.find((s) => s.id === p.siteTypeId)
                  const pct = projectProgressPct(p, processes)
                  return (
                    <Tabs.Tab key={p.id} value={p.id}>
                      <Stack gap={4} align="flex-start">
                        <span>{p.name}</span>
                        <TabTypeBadge
                          label={siteType?.name ?? '—'}
                          pct={pct}
                          hidden={!siteType}
                        />
                      </Stack>
                    </Tabs.Tab>
                  )
                })}
              </Tabs.List>
            </Tabs>
          </div>
          {tabFade.left && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: 60,
                background: 'linear-gradient(to left, transparent, var(--bg-base))',
                pointerEvents: 'none',
              }}
            />
          )}
          {tabFade.right && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 0,
                bottom: 0,
                width: 60,
                background: 'linear-gradient(to right, transparent, var(--bg-base))',
                pointerEvents: 'none',
              }}
            />
          )}
        </div>
      </Group>

      {!project ? (
        <Text c="dimmed">No active project selected.</Text>
      ) : (
        <Runner project={project} processes={processes} />
      )}
    </>
  )
}

function Runner({
  project,
  processes,
}: {
  project: Project
  processes: { id: string; name: string; siteTypeId: string | null; steps: ProcessStep[] }[]
}) {
  const updateProject = useAppStore((s) => s.updateProject)
  const setStepProgress = useAppStore((s) => s.setStepProgress)
  const setProjectData = useAppStore((s) => s.setProjectData)

  const siteTypes = useAppStore((s) => s.siteTypes)
  const allProjects = useAppStore((s) => s.projects)

  const generateProjectName = (typeId: string | null) => {
    if (!typeId) return ''
    const siteType = siteTypes.find((s) => s.id === typeId)
    if (!siteType) return ''
    const projectsOfType = allProjects.filter((p) => p.siteTypeId === typeId)
    const nextNumber = projectsOfType.length + 1
    return `${siteType.name} #${nextNumber}`
  }

  const handleDataChange = (data: Record<string, string>) => {
    setProjectData(project.id, data)
    const projectNameValue = data['PROJECT_NAME']?.trim()
    const finalName = projectNameValue || generateProjectName(project.siteTypeId)
    if (finalName && finalName !== project.name) {
      updateProject(project.id, { name: finalName })
    }
  }

  const template = processes.find((p) => p.id === project.processTemplateId) ?? null

  const choices = useMemo(() => projectChoices(project.progress), [project.progress])

  const flat = useMemo(
    () => (template ? flattenSteps(template.steps, choices) : []),
    [template, choices],
  )

  const [activeStepId, setActiveStepId] = useState<string | null>(flat[0]?.step.id ?? null)
  useEffect(() => {
    if (!activeStepId && flat.length > 0) setActiveStepId(flat[0].step.id)
    if (activeStepId && !flat.find((f) => f.step.id === activeStepId)) {
      setActiveStepId(flat[0]?.step.id ?? null)
    }
  }, [flat, activeStepId])

  const active = flat.find((f) => f.step.id === activeStepId)

  if (!template) {
    return (
      <Stack>
        <Text c="dimmed">This project has no process template assigned.</Text>
        <ProcessTemplateAssign
          project={project}
          processes={processes}
          onAssign={(id) => updateProject(project.id, { processTemplateId: id })}
        />
      </Stack>
    )
  }

  if (flat.length === 0) {
    return <Text c="dimmed">This process has no steps yet.</Text>
  }

  const completedCount = flat.filter((f) => project.progress[f.step.id]?.done).length
  const total = flat.length
  const pct = total === 0 ? 0 : Math.round((completedCount / total) * 100)

  const markDone = (stepId: string, done = true) => {
    void setStepProgress(project.id, stepId, { done })
    if (done) {
      const idx = flat.findIndex((f) => f.step.id === stepId)
      const next = flat[idx + 1]
      if (next) setActiveStepId(next.step.id)
    }
  }

  return (
    <div className={layout.split3} style={{ height: 'calc(100vh - 200px)' }}>
      <div className={layout.panel}>
        <div className={layout.panelHeader}>
          <span className={layout.panelTitle}>Timeline</span>
          <Badge variant="light" size="sm">
            {completedCount}/{total}
          </Badge>
        </div>
        <Progress value={pct} size="xs" mb="sm" />
        <div className={layout.panelScroll}>
          <Stack gap={4}>
            {flat.map((f) => {
              const Icon = stepIcon[f.step.type]
              const done = project.progress[f.step.id]?.done
              const isActive = f.step.id === activeStepId
              return (
                <button
                  key={f.step.id + f.path.join('|')}
                  type="button"
                  className={`${layout.itemRow} ${isActive ? layout.itemRowActive : ''}`}
                  style={{ paddingLeft: 12 + f.depth * 16 }}
                  onClick={() => setActiveStepId(f.step.id)}
                >
                  {done ? (
                    <IconCircleCheckFilled
                      size={16}
                      style={{ color: 'var(--success)', flex: '0 0 auto' }}
                    />
                  ) : (
                    <IconCircle
                      size={16}
                      style={{ color: 'var(--text-muted)', flex: '0 0 auto' }}
                    />
                  )}
                  <Icon size={14} style={{ flex: '0 0 auto', color: 'var(--text-muted)' }} />
                  <div className={layout.itemMain}>
                    <div className={layout.itemTitle}>{f.step.title}</div>
                  </div>
                </button>
              )
            })}
          </Stack>
        </div>
      </div>

      <div className={layout.panel} style={{ overflow: 'auto' }}>
        {active ? (
          <StepRunner
            step={active.step}
            project={project}
            onChoose={(branchId, optionId) =>
              setStepProgress(project.id, branchId, {
                branchChoice: optionId,
                done: true,
              })
            }
            onMarkDone={(done) => markDone(active.step.id, done)}
            onDataChange={(data) => setProjectData(project.id, data)}
            onChecklistChange={(items, allDone) =>
              setStepProgress(project.id, active.step.id, { checklistDone: items, done: allDone })
            }
          />
        ) : (
          <Text c="dimmed">Select a step.</Text>
        )}
      </div>

      <div className={layout.panel} style={{ overflow: 'auto' }}>
        <SidePanel
          project={project}
          onChange={handleDataChange}
        />
      </div>
    </div>
  )
}

function ExportStepView({
  step,
  project,
  onMarkDone,
  onDataChange,
  done,
}: {
  step: ExportStep
  project: Project
  onMarkDone: (d: boolean) => void
  onDataChange: (data: Record<string, string>) => void
  done: boolean
}) {
  const [loading, setLoading] = useState(false)

  const handleExport = async () => {
    setLoading(true)
    try {
      await prepareProject(project.id, true, step.templateId)
      onDataChange({
        ...project.data,
        PREPARE_STATUS: 'prepared',
        PREPARED_AT: new Date().toISOString(),
      })
      const base =
        project.data.DOMAIN?.trim() ||
        project.data.PROJECT_NAME?.trim() ||
        project.name ||
        'project'
      const safe = base.replace(/[^\w.-]+/g, '_')
      await downloadProjectArchive(project.id, `${safe}.zip`)
      if (!done) onMarkDone(true)
    } catch (e: unknown) {
      notifications.show({
        color: 'red',
        message: e instanceof Error ? e.message : 'Export failed',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Stack>
      <Text size="sm" c="dimmed">
        Creates the site workspace on the server and downloads the zip.
      </Text>
      <Group>
        <Button
          variant="filled"
          loading={loading}
          leftSection={<IconPackage size={14} />}
          onClick={() => void handleExport()}
        >
          Export
        </Button>
        <Button
          variant={done ? 'light' : 'default'}
          size="sm"
          onClick={() => onMarkDone(!done)}
        >
          {done ? 'Mark incomplete' : 'Mark done'}
        </Button>
      </Group>
    </Stack>
  )
}

function SidePanel({
  project,
  onChange,
}: {
  project: Project
  onChange: (data: Record<string, string>) => void
}) {
  const siteTypes = useAppStore((s) => s.siteTypes)
  const siteType = siteTypes.find((s) => s.id === project.siteTypeId)
  const hasRecords = !!siteType?.recordsTemplate?.trim()
  const [tab, setTab] = useState<string>('data')

  return (
    <Tabs value={tab} onChange={(v) => v && setTab(v)} keepMounted={false}>
      <Tabs.List>
        <Tabs.Tab value="data">Project data</Tabs.Tab>
        <Tabs.Tab value="records" disabled={!hasRecords}>
          Records
        </Tabs.Tab>
      </Tabs.List>
      <Tabs.Panel value="data" pt="sm">
        <ProjectDataPanel project={project} onChange={onChange} />
      </Tabs.Panel>
      <Tabs.Panel value="records" pt="sm">
        {siteType ? (
          <RecordsPanel template={siteType.recordsTemplate ?? ''} data={project.data} />
        ) : (
          <Text c="dimmed" size="sm">
            Project has no site type.
          </Text>
        )}
      </Tabs.Panel>
    </Tabs>
  )
}

function ProjectDataPanel({
  project,
  onChange,
}: {
  project: Project
  onChange: (data: Record<string, string>) => void
}) {
  const placeholders = useAppStore((s) => s.placeholders)
  const countries = useAppStore((s) => s.countries)
  const projectPlaceholders = useMemo(
    () => placeholders.filter((p) => p.scope === 'project'),
    [placeholders],
  )

  const keys = useMemo(() => {
    const set = new Set<string>(projectPlaceholders.map((p) => p.name))
    Object.keys(project.data).forEach((k) => {
      if (k !== 'PROJECT_NAME') set.add(k)
    })
    return Array.from(set)
  }, [projectPlaceholders, project.data])

  const siteTypes = useAppStore((s) => s.siteTypes)
  const allProjects = useAppStore((s) => s.projects)

  const generateProjectName = (typeId: string | null) => {
    if (!typeId) return ''
    const siteType = siteTypes.find((s) => s.id === typeId)
    if (!siteType) return ''
    const projectsOfType = allProjects.filter((p) => p.siteTypeId === typeId)
    const nextNumber = projectsOfType.length + 1
    return `${siteType.name} #${nextNumber}`
  }

  const commit = (key: string, value: string) => {
    if ((project.data[key] ?? '') === value) return
    if (key === 'PROJECT_NAME' && !value.trim()) {
      const generatedName = generateProjectName(project.siteTypeId)
      onChange({ ...project.data, [key]: generatedName })
    } else {
      onChange({ ...project.data, [key]: value })
    }
  }

  const projectNameValue = project.data['PROJECT_NAME'] ?? project.name ?? ''

  const copyIcon = projectNameValue ? (
    <CopyButton value={projectNameValue} timeout={1200}>
      {({ copied, copy }) => (
        <Tooltip label={copied ? 'Copied' : 'Copy'}>
          <ActionIcon size="sm" variant="subtle" onClick={copy}>
            {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
          </ActionIcon>
        </Tooltip>
      )}
    </CopyButton>
  ) : null

  return (
    <Stack gap={8}>
      <BufferedTextInput
        label="PROJECT_NAME"
        size="xs"
        value={projectNameValue}
        onCommit={(v) => commit('PROJECT_NAME', v)}
        rightSection={copyIcon}
      />

      {keys.length === 0 && (
        <Text c="dimmed" size="sm">
          No placeholders defined. Add some in Settings or fill data via timeline steps.
        </Text>
      )}
      {keys.map((k) => {
        const value = project.data[k] ?? ''
        const mask = maskForKey(k, project.data, countries)
        const copyIcon = value ? (
          <CopyButton value={value} timeout={1200}>
            {({ copied, copy }) => (
              <Tooltip label={copied ? 'Copied' : 'Copy'}>
                <ActionIcon size="sm" variant="subtle" onClick={copy}>
                  {copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                </ActionIcon>
              </Tooltip>
            )}
          </CopyButton>
        ) : null
        if (mask) {
          return (
            <MaskedInput
              key={k}
              label={k}
              size="xs"
              mask={mask}
              value={value}
              onCommit={(v) => commit(k, v)}
              rightSection={copyIcon}
            />
          )
        }
        return (
          <BufferedTextInput
            key={k}
            label={k}
            size="xs"
            value={value}
            onCommit={(v) => commit(k, v)}
            rightSection={copyIcon}
          />
        )
      })}
    </Stack>
  )
}

function RecordsPanel({
  template,
  data,
}: {
  template: string
  data: Record<string, string>
}) {
  const rendered = useMemo(() => substitutePlaceholders(template, data), [template, data])
  const lines = rendered.split('\n')

  if (!template.trim()) {
    return (
      <Text c="dimmed" size="sm">
        No records template. Add one in Settings → Site Types.
      </Text>
    )
  }

  return (
    <Stack gap={6}>
      <Group justify="flex-end">
        <CopyButton value={rendered} timeout={1500}>
          {({ copied, copy }) => (
            <Button
              size="xs"
              variant="light"
              leftSection={copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
              onClick={copy}
            >
              {copied ? 'Copied' : 'Copy all'}
            </Button>
          )}
        </CopyButton>
      </Group>
      <div
        style={{
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 10,
          padding: 10,
          fontFamily: 'monospace',
          fontSize: 12,
          lineHeight: 1.55,
        }}
      >
        {lines.map((line, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              minHeight: 20,
              whiteSpace: 'pre-wrap',
            }}
          >
            <div style={{ flex: 1, wordBreak: 'break-all' }}>
              {line || '\u00a0'}
            </div>
            {line.trim() && (
              <CopyButton value={line} timeout={1200}>
                {({ copied, copy }) => (
                  <Tooltip label={copied ? 'Copied' : 'Copy line'}>
                    <ActionIcon size="xs" variant="subtle" onClick={copy}>
                      {copied ? <IconCheck size={12} /> : <IconCopy size={12} />}
                    </ActionIcon>
                  </Tooltip>
                )}
              </CopyButton>
            )}
          </div>
        ))}
      </div>
    </Stack>
  )
}

function ProcessTemplateAssign({
  project,
  processes,
  onAssign,
}: {
  project: Project
  processes: { id: string; name: string; siteTypeId: string | null }[]
  onAssign: (id: string) => void
}) {
  const filtered = processes.filter(
    (p) => !p.siteTypeId || p.siteTypeId === project.siteTypeId,
  )
  const [selected, setSelected] = useState<string | null>(null)
  return (
    <Group>
      <Select
        placeholder="Choose process template"
        data={filtered.map((p) => ({ value: p.id, label: p.name }))}
        value={selected}
        onChange={setSelected}
        w={300}
      />
      <Button
        leftSection={<IconLink size={16} />}
        disabled={!selected}
        onClick={() => selected && onAssign(selected)}
      >
        Assign
      </Button>
    </Group>
  )
}

function StepRunner({
  step,
  project,
  onChoose,
  onMarkDone,
  onDataChange,
  onChecklistChange,
}: {
  step: ProcessStep
  project: Project
  onChoose: (branchId: string, optionId: string) => void
  onMarkDone: (done: boolean) => void
  onDataChange: (data: Record<string, string>) => void
  onChecklistChange: (items: string[], allDone: boolean) => void
}) {
  const Icon = stepIcon[step.type]
  const done = !!project.progress[step.id]?.done

  return (
    <Stack style={{ height: '100%' }}>
      <Group>
        <Icon size={20} style={{ color: 'var(--accent)' }} />
        <Text fw={600} size="lg" style={{ flex: 1 }}>
          {step.title}
        </Text>
        <Badge variant={done ? 'filled' : 'light'} color={done ? 'green' : 'gray'}>
          {done ? 'Done' : 'Pending'}
        </Badge>
      </Group>

      {step.type === 'prompt' && (
        <PromptStepBlock
          step={step}
          project={project}
          onMarkDone={onMarkDone}
          onDataChange={onDataChange}
          done={done}
        />
      )}
      {step.type === 'instruction' && (
        <InstructionStepView step={step} project={project} onMarkDone={onMarkDone} done={done} />
      )}
      {step.type === 'data_form' && (
        <DataFormStepView
          step={step}
          project={project}
          onDataChange={onDataChange}
          onMarkDone={onMarkDone}
          done={done}
        />
      )}
      {step.type === 'checklist' && (
        <ChecklistStepView
          step={step}
          project={project}
          onChecklistChange={onChecklistChange}
          onMarkDone={onMarkDone}
          done={done}
        />
      )}
      {step.type === 'branch' && (
        <BranchStepView
          step={step}
          project={project}
          onChoose={(optionId, value) => {
            onDataChange({ ...project.data, [step.dataKey]: value })
            onChoose(step.id, optionId)
          }}
        />
      )}
      {step.type === 'export' && (
        <ExportStepView
          step={step}
          project={project}
          onMarkDone={onMarkDone}
          onDataChange={onDataChange}
          done={done}
        />
      )}

      {step.note && <InstructionNote text={step.note} data={project.data} />}

      {step.resultKey && step.type !== 'prompt' && (
        <StepResultField
          resultKey={step.resultKey}
          project={project}
          onDataChange={onDataChange}
        />
      )}
    </Stack>
  )
}

function PromptStepBlock({
  step,
  project,
  onMarkDone,
  onDataChange,
  done,
}: {
  step: PromptStep
  project: Project
  onMarkDone: (d: boolean) => void
  onDataChange: (data: Record<string, string>) => void
  done: boolean
}) {
  const prompts = useAppStore((s) => s.prompts)
  const prompt = prompts.find((p) => p.id === step.promptId)
  const renderedText = useMemo(() => {
    if (!prompt) return ''
    const html = substitutePlaceholders(prompt.content, project.data, { html: true })
    return htmlToPlainText(html)
  }, [prompt, project.data])

  return (
    <>
      <PromptStepView step={step} project={project} onMarkDone={onMarkDone} done={done} />
      {step.resultKey && (
        <StepResultField
          resultKey={step.resultKey}
          project={project}
          onDataChange={onDataChange}
          aiPromptText={step.aiModelId ? renderedText : undefined}
          aiModelId={step.aiModelId ?? undefined}
          withImages
        />
      )}
    </>
  )
}

function InstructionNote({ text, data }: { text: string; data: Record<string, string> }) {
  return (
    <div
      style={{
        background: 'var(--accent-soft)',
        border: '1px solid var(--border-subtle)',
        borderRadius: 10,
        padding: '10px 12px',
        fontSize: 13,
        lineHeight: 1.55,
        whiteSpace: 'pre-wrap',
      }}
    >
      <InstructionText text={text} data={data} />
    </div>
  )
}

function InstructionText({
  text,
  data,
  empty,
}: {
  text?: string
  data: Record<string, string>
  empty?: string
}) {
  if (!text) return <span style={{ color: 'var(--text-muted)' }}>{empty ?? 'No content.'}</span>

  const substituteText = (value: string) =>
    value.replace(/\*\*([^*]+)\*\*/g, (_, key: string) => data[key.trim()] ?? key.trim())

  const parts = text.split(/(\[\[[\s\S]+?\]\]|\*\*[^*]+\*\*)/g)

  return (
    <>
      {parts.map((part, index) => {
        const copyMatch = part.match(/^\[\[([\s\S]+)\]\]$/)
        if (copyMatch) {
          const value = substituteText(copyMatch[1].trim())

          return (
            <CopyButton key={`${index}-${value}`} value={value} timeout={1000}>
              {({ copied, copy }) => (
                <button
                  type="button"
                  onClick={copy}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    maxWidth: '100%',
                    margin: '0 3px',
                    padding: '2px 8px',
                    border: 'none',
                    borderRadius: 999,
                    background: 'var(--accent-soft)',
                    color: 'var(--text-primary)',
                    font: 'inherit',
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  {copied ? 'Copied' : value}
                </button>
              )}
            </CopyButton>
          )
        }

        const tokenMatch = part.match(/^\*\*([^*]+)\*\*$/)
        if (tokenMatch) {
          const key = tokenMatch[1].trim()
          return <span key={`${index}-${key}`}>{data[key] ?? key}</span>
        }

        return <span key={`${index}-${part}`}>{part}</span>
      })}
    </>
  )
}

function StepResultField({
  resultKey,
  project,
  onDataChange,
  aiPromptText,
  aiModelId,
  withImages = false,
}: {
  resultKey: string
  project: Project
  onDataChange: (data: Record<string, string>) => void
  aiPromptText?: string
  aiModelId?: string
  withImages?: boolean
}) {
  const value = project.data[resultKey] ?? ''
  const imagesKey = resultImagesKey(resultKey)
  const imageUrls = withImages ? parseImageList(project.data[imagesKey]) : []
  const [generating, setGenerating] = useState(false)

  const handleAiGenerate = async () => {
    if (!aiModelId) return
    if (!aiPromptText?.trim()) {
      notifications.show({ color: 'red', message: 'No prompt text to generate from' })
      return
    }
    if (value.trim() && !window.confirm('Replace existing result with AI output?')) return

    setGenerating(true)
    notifications.show({
      id: 'ai-generate-progress',
      color: 'blue',
      autoClose: false,
      message:
        'Generating… Large models can take several minutes. Keep this tab open.',
    })
    try {
      const { text } = await generateChat(
        imageUrls.length
          ? [userVisionMessage(aiPromptText, imageUrls)]
          : [userTextMessage(aiPromptText)],
        aiModelId,
      )
      onDataChange({ ...project.data, [resultKey]: text })
      notifications.show({ color: 'green', message: 'Result generated' })
    } catch (e: unknown) {
      notifications.show({
        color: 'red',
        message: e instanceof Error ? e.message : 'Generate failed',
      })
    } finally {
      notifications.hide('ai-generate-progress')
      setGenerating(false)
    }
  }

  return (
    <Stack gap={6} mt="sm">
      <Group justify="space-between" wrap="nowrap" align="center">
        <Text size="sm" fw={600}>
          Result <code>({resultKey})</code>
        </Text>
        <Group gap="xs" wrap="nowrap">
          {aiPromptText !== undefined && aiModelId && (
            <Tooltip label="Generate into result">
              <ActionIcon
                variant="light"
                size="lg"
                loading={generating}
                aria-label="Generate with AI"
                onClick={() => void handleAiGenerate()}
              >
                <IconSparkles size={16} />
              </ActionIcon>
            </Tooltip>
          )}
          {value && (
            <CopyButton value={value} timeout={1200}>
              {({ copied, copy }) => (
                <Button
                  variant="light"
                  leftSection={copied ? <IconCheck size={14} /> : <IconCopy size={14} />}
                  onClick={copy}
                >
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              )}
            </CopyButton>
          )}
        </Group>
      </Group>
      <BufferedTextarea
        placeholder="Paste the step result here. It will be saved to project data and can be reused in later steps via placeholders."
        autosize
        minRows={3}
        maxRows={8}
        value={value}
        onCommit={(v) => onDataChange({ ...project.data, [resultKey]: v })}
      />
      {withImages && (
        <StepImageAttachments
          value={project.data[imagesKey] ?? ''}
          onChange={(raw) => onDataChange({ ...project.data, [imagesKey]: raw })}
        />
      )}
    </Stack>
  )
}

function PromptStepView({
  step,
  project,
  onMarkDone,
  done,
}: {
  step: PromptStep
  project: Project
  onMarkDone: (d: boolean) => void
  done: boolean
}) {
  const prompts = useAppStore((s) => s.prompts)
  const prompt = prompts.find((p) => p.id === step.promptId)
  const renderedHtml = useMemo(() => {
    if (!prompt) return ''
    return substitutePlaceholders(prompt.content, project.data, { html: true })
  }, [prompt, project.data])
  const renderedText = useMemo(() => htmlToPlainText(renderedHtml), [renderedHtml])

  if (!prompt) {
    return <Text c="dimmed">No prompt selected for this step.</Text>
  }

  return (
    <Stack style={{ flex: 1, minHeight: 0 }}>
      <Group justify="space-between">
        <Text size="sm" c="dimmed">
          Prompt: <strong>{prompt.title}</strong>
        </Text>
        <Group gap="xs">
          <CopyButton value={renderedText} timeout={1500}>
            {({ copied, copy }) => (
              <Tooltip label={copied ? 'Copied' : 'Copy as plain text'}>
                <ActionIcon variant="light" size="lg" onClick={copy}>
                  {copied ? <IconCheck size={16} /> : <IconCopy size={16} />}
                </ActionIcon>
              </Tooltip>
            )}
          </CopyButton>
          <Button
            variant={done ? 'light' : 'filled'}
            leftSection={<IconCheck size={14} />}
            onClick={() => onMarkDone(!done)}
          >
            {done ? 'Mark incomplete' : 'Mark done'}
          </Button>
        </Group>
      </Group>
      <div
        className="prompt-rendered"
        style={{
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 12,
          padding: 16,
          flex: 1,
          overflow: 'auto',
          fontSize: 14,
          lineHeight: 1.6,
        }}
        dangerouslySetInnerHTML={{ __html: renderedHtml }}
      />
    </Stack>
  )
}

function InstructionStepView({
  step,
  project,
  onMarkDone,
  done,
}: {
  step: InstructionStep
  project: Project
  onMarkDone: (d: boolean) => void
  done: boolean
}) {
  return (
    <Stack>
      <div
        style={{
          background: 'var(--bg-elevated)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 12,
          padding: 16,
          whiteSpace: 'pre-wrap',
          fontSize: 14,
          lineHeight: 1.6,
        }}
      >
        <InstructionText text={step.content} data={project.data} />
      </div>
      <Group>
        <Button
          variant={done ? 'light' : 'filled'}
          leftSection={<IconCheck size={14} />}
          onClick={() => onMarkDone(!done)}
        >
          {done ? 'Mark incomplete' : 'Mark done'}
        </Button>
      </Group>
    </Stack>
  )
}

function DataFormStepView({
  step,
  project,
  onDataChange,
  onMarkDone,
  done,
}: {
  step: DataFormStep
  project: Project
  onDataChange: (data: Record<string, string>) => void
  onMarkDone: (d: boolean) => void
  done: boolean
}) {
  const countries = useAppStore((s) => s.countries)
  const passwordGeneratorSettings = useAppStore((s) => s.passwordGeneratorSettings)
  const proxyGeneratorSettings = useAppStore((s) => s.proxyGeneratorSettings)
  const loginGeneratorSettings = useAppStore((s) => s.loginGeneratorSettings)
  const commit = (key: string, value: string) => {
    if ((project.data[key] ?? '') === value) return
    onDataChange({ ...project.data, [key]: value })
  }

  return (
    <Stack gap={10}>
      {step.fields.length === 0 && (
        <Text c="dimmed" size="sm">
          This data form has no fields.
        </Text>
      )}
      {step.fields.map((f) => {
        const value = project.data[f.key] ?? ''
        if (f.type === 'textarea') {
          return (
            <Stack key={f.id} gap={4}>
              <BufferedTextarea
                label={f.label}
                placeholder={f.placeholder}
                autosize
                minRows={3}
                value={value}
                onCommit={(v) => commit(f.key, v)}
              />
              {f.note && <InstructionNote text={f.note} data={project.data} />}
            </Stack>
          )
        }
        if (f.type === 'password') {
          return (
            <Stack key={f.id} gap={4}>
              <BufferedPasswordInput
                label={f.label}
                placeholder={f.placeholder}
                value={value}
                onCommit={(v) => commit(f.key, v)}
                passwordGeneratorSettings={passwordGeneratorSettings}
              />
              {f.note && <InstructionNote text={f.note} data={project.data} />}
            </Stack>
          )
        }
        if (f.type === 'login') {
          return (
            <Stack key={f.id} gap={4}>
              <BufferedLoginInput
                label={f.label}
                placeholder={f.placeholder}
                value={value}
                maxLength={f.maxLength}
                onCommit={(v) => commit(f.key, v)}
                onGenerate={() => {
                  const next = pickLogin(
                    loginGeneratorSettings.templates,
                    project.data,
                    f.maxLength,
                    value,
                  )
                  if (!next || !next.value) {
                    notifications.show({
                      color: 'red',
                      message: next?.missing.length
                        ? `Fill ${next.missing.join(', ')} first`
                        : 'No login template produced a value',
                    })
                    return null
                  }
                  if (f.maxLength && next.value.length > f.maxLength) {
                    notifications.show({
                      color: 'red',
                      message: `Generated login is ${next.value.length} chars, max is ${f.maxLength}`,
                    })
                    return null
                  }
                  return next.value
                }}
              />
              {f.note && <InstructionNote text={f.note} data={project.data} />}
            </Stack>
          )
        }
        if (f.type === 'country') {
          return (
            <Stack key={f.id} gap={4}>
              <Select
                label={f.label}
                placeholder={f.placeholder ?? 'Choose country'}
                data={countries.map((c) => ({ value: c.id, label: c.name }))}
                value={countries.find((c) => c.name === value)?.id ?? null}
                onChange={(id) => {
                  const c = countries.find((cc) => cc.id === id)
                  if (!c) return
                  onDataChange({
                    ...project.data,
                    [f.key]: c.name,
                    [`${f.key}_PHONE`]: c.phoneFormat,
                    [`${f.key}_ZIP`]: c.zipFormat,
                    [`${f.key}_CITY`]: c.city,
                    [`${f.key}_CODE`]: c.countryCode,
                  })
                }}
              />
              {f.note && <InstructionNote text={f.note} data={project.data} />}
            </Stack>
          )
        }
        if (f.type === 'proxy') {
          return (
            <Stack key={f.id} gap={4}>
              <BufferedGeneratedInput
                label={f.label}
                placeholder={f.placeholder}
                value={value}
                onCommit={(v) => commit(f.key, v)}
                generateLabel="Generate proxy"
                onGenerate={() => {
                  const code = resolveCountryCode(project.data, countries)
                  if (!code) {
                    notifications.show({
                      color: 'red',
                      message: 'Select a country first',
                    })
                    return null
                  }
                  return generateProxy(proxyGeneratorSettings, code)
                }}
              />
              {f.note && <InstructionNote text={f.note} data={project.data} />}
            </Stack>
          )
        }
        return (
          <Stack key={f.id} gap={4}>
            <BufferedTextInput
              label={f.label}
              placeholder={f.placeholder}
              value={value}
              onCommit={(v) => commit(f.key, v)}
            />
            {f.note && <InstructionNote text={f.note} data={project.data} />}
          </Stack>
        )
      })}
      <Group>
        <Button
          variant={done ? 'light' : 'filled'}
          leftSection={<IconCheck size={14} />}
          onClick={() => onMarkDone(!done)}
        >
          {done ? 'Mark incomplete' : 'Mark done'}
        </Button>
      </Group>
    </Stack>
  )
}

function ChecklistStepView({
  step,
  project,
  onChecklistChange,
  onMarkDone,
  done,
}: {
  step: ChecklistStep
  project: Project
  onChecklistChange: (items: string[], allDone: boolean) => void
  onMarkDone: (d: boolean) => void
  done: boolean
}) {
  const checklists = useAppStore((s) => s.checklists)
  const tpl = checklists.find((c) => c.id === step.templateId)
  const checked = project.progress[step.id]?.checklistDone ?? []

  if (!tpl) return <Text c="dimmed">No checklist template selected.</Text>

  const toggle = (item: string) => {
    const next = checked.includes(item)
      ? checked.filter((i) => i !== item)
      : [...checked, item]
    onChecklistChange(next, next.length === tpl.items.length)
  }

  return (
    <Stack>
      <Stack gap={6}>
        {tpl.items.map((item) => (
          <Checkbox
            key={item}
            label={item}
            checked={checked.includes(item)}
            onChange={() => toggle(item)}
          />
        ))}
      </Stack>
      <Group>
        <Button
          variant={done ? 'light' : 'filled'}
          leftSection={<IconCheck size={14} />}
          onClick={() => {
            if (done) {
              onMarkDone(false)
              return
            }
            onChecklistChange(tpl.items, true)
            onMarkDone(true)
          }}
        >
          {done ? 'Mark incomplete' : 'Mark all done'}
        </Button>
      </Group>
    </Stack>
  )
}

function BranchStepView({
  step,
  project,
  onChoose,
}: {
  step: BranchStep
  project: Project
  onChoose: (optionId: string, value: string) => void
}) {
  const current = project.progress[step.id]?.branchChoice
  return (
    <Stack>
      <Text size="sm" c="dimmed">
        Pick an option to continue. Stored as <code>{step.dataKey}</code>.
      </Text>
      <Stack gap={8}>
        {step.options.map((o) => {
          const selected = current === o.id
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => onChoose(o.id, o.value)}
              style={{
                background: selected ? 'var(--accent-soft)' : 'var(--bg-elevated)',
                border: `1px solid ${
                  selected ? 'var(--accent)' : 'var(--border-subtle)'
                }`,
                borderRadius: 12,
                padding: '14px 16px',
                color: 'var(--text-primary)',
                textAlign: 'left',
                cursor: 'pointer',
              }}
            >
              <Group justify="space-between">
                <Text fw={500}>{o.label}</Text>
                {selected && (
                  <Badge variant="light">
                    Selected
                  </Badge>
                )}
              </Group>
              <Text size="xs" c="dimmed" mt={4}>
                Value: <code>{o.value}</code> · {o.steps.length} sub-step
                {o.steps.length === 1 ? '' : 's'}
              </Text>
            </button>
          )
        })}
      </Stack>
    </Stack>
  )
}
