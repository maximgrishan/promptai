import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ActionIcon,
  Badge,
  Button,
  Checkbox,
  CopyButton,
  Group,
  Modal,
  Select,
  Stack,
  Tabs,
  Text,
  TextInput,
  Title,
  Tooltip,
} from '@mantine/core'
import { IconCheck, IconCopy, IconPlus, IconRoute, IconTrash } from '@tabler/icons-react'
import { useAppStore } from '../store/useAppStore'
import layout from '../components/PageLayout.module.css'
import { BufferedTextInput, MaskedInput } from '../components/BufferedInput'
import { maskForKey } from '../lib/placeholders'
import type { Project, ProjectStatus } from '../types/domain'
import { notifications } from '@mantine/notifications'

const STATUSES: { value: ProjectStatus; label: string; color: string }[] = [
  { value: 'active', label: 'Active', color: 'violet' },
  { value: 'done', label: 'Done', color: 'green' },
  { value: 'archived', label: 'Archived', color: 'gray' },
]

export function ProjectsPage() {
  const navigate = useNavigate()
  const { projectId } = useParams()
  const projects = useAppStore((s) => s.projects)
  const siteTypes = useAppStore((s) => s.siteTypes)
  const processes = useAppStore((s) => s.processes)
  const addProject = useAppStore((s) => s.addProject)
  const updateProject = useAppStore((s) => s.updateProject)
  const setProjectData = useAppStore((s) => s.setProjectData)
  const removeProject = useAppStore((s) => s.removeProject)
  const removeProjects = useAppStore((s) => s.removeProjects)

  const [filter, setFilter] = useState<ProjectStatus>('active')
  const [createOpen, setCreateOpen] = useState(false)
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set())

  const selected = projects.find((p) => p.id === projectId) ?? null
  const filtered = useMemo(
    () => projects.filter((p) => p.status === filter),
    [projects, filter],
  )
  const sectionLabel = STATUSES.find((s) => s.value === filter)?.label ?? filter

  const toggleChecked = (id: string, checked: boolean) => {
    setCheckedIds((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })
  }

  const afterDelete = (deletedIds: string[]) => {
    setCheckedIds((prev) => {
      const next = new Set(prev)
      deletedIds.forEach((id) => next.delete(id))
      return next
    })
    if (projectId && deletedIds.includes(projectId)) {
      navigate('/projects')
    }
  }

  const deleteProjects = async (ids: string[], message: string) => {
    if (ids.length === 0) return
    if (!confirm(message)) return
    try {
      await removeProjects(ids)
      afterDelete(ids)
    } catch (e: any) {
      notifications.show({ color: 'red', message: e?.message ?? 'Delete failed' })
    }
  }

  return (
    <>
      <div className={layout.pageHeader}>
        <div>
          <h2 className={layout.pageTitle}>Projects</h2>
          <div className={layout.pageSubtitle}>
            Each project is bound to a site type and follows its process timeline.
          </div>
        </div>
        <div className={layout.pageActions}>
          <Button leftSection={<IconPlus size={16} />} onClick={() => setCreateOpen(true)}>
            New project
          </Button>
        </div>
      </div>

      <div className={layout.split}>
        <div className={layout.panel}>
          <Tabs
            value={filter}
            onChange={(v) => {
              setFilter((v as ProjectStatus) ?? 'active')
              setCheckedIds(new Set())
            }}
          >
            <Tabs.List>
              {STATUSES.map((s) => (
                <Tabs.Tab key={s.value} value={s.value}>
                  {s.label}
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs>
          {filtered.length > 0 && (
            <Group gap={6} mt={10} wrap="nowrap">
              <Button
                variant="light"
                color="red"
                size="xs"
                leftSection={<IconTrash size={12} />}
                disabled={checkedIds.size === 0}
                onClick={() =>
                  void deleteProjects(
                    filtered.filter((p) => checkedIds.has(p.id)).map((p) => p.id),
                    `Delete ${checkedIds.size} selected project(s)?`,
                  )
                }
              >
                Delete selected
              </Button>
              <Button
                variant="subtle"
                color="red"
                size="xs"
                onClick={() =>
                  void deleteProjects(
                    filtered.map((p) => p.id),
                    `Delete all ${filtered.length} project(s) in ${sectionLabel}?`,
                  )
                }
              >
                Delete all
              </Button>
            </Group>
          )}
          <div className={layout.panelScroll} style={{ marginTop: 12 }}>
            <Stack gap={4}>
              {filtered.length === 0 && (
                <Text c="dimmed" size="sm" px="xs">
                  No projects in this list.
                </Text>
              )}
              {filtered.map((p) => {
                const st = siteTypes.find((s) => s.id === p.siteTypeId)
                return (
                  <div
                    key={p.id}
                    className={`${layout.itemRow} ${
                      selected?.id === p.id ? layout.itemRowActive : ''
                    }`}
                  >
                    <Checkbox
                      size="xs"
                      checked={checkedIds.has(p.id)}
                      onChange={(e) => toggleChecked(p.id, e.currentTarget.checked)}
                      onClick={(e) => e.stopPropagation()}
                      styles={{
                        root: { cursor: 'pointer' },
                        input: { cursor: 'pointer' },
                        inner: { cursor: 'pointer' },
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => navigate(`/projects/${p.id}`)}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        background: 'none',
                        border: 'none',
                        padding: 0,
                        textAlign: 'left',
                        cursor: 'pointer',
                        color: 'inherit',
                      }}
                    >
                      <div className={layout.itemMain}>
                        <div className={layout.itemTitle}>{p.name}</div>
                        <div className={layout.itemMeta}>
                          {st?.name ?? 'No type'} · {p.data?.['DOMAIN'] || 'no domain'}
                        </div>
                      </div>
                    </button>
                  </div>
                )
              })}
            </Stack>
          </div>
        </div>

        <div className={layout.panel}>
          {selected ? (
            <ProjectDetail
              key={selected.id}
              project={selected}
              siteTypes={siteTypes}
              processes={processes}
              onRename={(name) => {
                void updateProject(selected.id, { name })
                void setProjectData(selected.id, { ...selected.data, PROJECT_NAME: name })
              }}
              onChangeStatus={(status) => updateProject(selected.id, { status })}
              onChangeProcess={(processTemplateId) =>
                updateProject(selected.id, { processTemplateId })
              }
              onDataChange={(data) => setProjectData(selected.id, data)}
              onDelete={async () => {
                if (confirm(`Delete project "${selected.name}"?`)) {
                  await removeProject(selected.id)
                  navigate('/projects')
                }
              }}
              onOpenProcess={() => navigate(`/process/${selected.id}`)}
            />
          ) : (
            <div className={layout.emptyState}>
              <Stack align="center" gap="xs">
                <Text>Select a project or create a new one.</Text>
                <Button leftSection={<IconPlus size={16} />} onClick={() => setCreateOpen(true)}>
                  New project
                </Button>
              </Stack>
            </div>
          )}
        </div>
      </div>

      <CreateProjectModal
        opened={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreate={async (payload) => {
          try {
            const created = await addProject({
              ...payload,
              status: 'active',
              data: {},
              progress: {},
            })
            setCreateOpen(false)
            navigate(`/projects/${created.id}`)
          } catch (e: any) {
            notifications.show({ color: 'red', message: e?.message ?? 'Error' })
          }
        }}
      />
    </>
  )
}

function CreateProjectModal({
  opened,
  onClose,
  onCreate,
}: {
  opened: boolean
  onClose: () => void
  onCreate: (p: {
    name: string
    siteTypeId: string | null
    processTemplateId: string | null
  }) => void
}) {
  const siteTypes = useAppStore((s) => s.siteTypes)
  const processes = useAppStore((s) => s.processes)
  const projects = useAppStore((s) => s.projects)
  const [name, setName] = useState('')
  const [siteTypeId, setSiteTypeId] = useState<string | null>(null)
  const [processTemplateId, setProcessTemplateId] = useState<string | null>(null)

  const filteredProcesses = processes.filter(
    (p) => !p.siteTypeId || p.siteTypeId === siteTypeId,
  )

  const generateProjectName = (typeId: string | null) => {
    if (!typeId) return ''
    const siteType = siteTypes.find((s) => s.id === typeId)
    if (!siteType) return ''
    const projectsOfType = projects.filter((p) => p.siteTypeId === typeId)
    const nextNumber = projectsOfType.length + 1
    return `${siteType.name} #${nextNumber}`
  }

  const handleSubmit = () => {
    if (!siteTypeId) return
    const finalName = name.trim() || generateProjectName(siteTypeId)
    onCreate({ name: finalName, siteTypeId, processTemplateId })
    setName('')
    setSiteTypeId(null)
    setProcessTemplateId(null)
  }

  return (
    <Modal opened={opened} onClose={onClose} title="New project" centered>
      <Stack>
        <TextInput
          label="Project name (optional)"
          placeholder={siteTypeId ? generateProjectName(siteTypeId) : 'My new site'}
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          autoFocus
        />
        <Select
          label="Site type"
          required
          data={siteTypes.map((s) => ({ value: s.id, label: s.name }))}
          value={siteTypeId}
          onChange={setSiteTypeId}
          placeholder={siteTypes.length === 0 ? 'Create a site type first' : 'Choose…'}
          disabled={siteTypes.length === 0}
        />
        <Select
          label="Process template (optional)"
          data={filteredProcesses.map((p) => ({ value: p.id, label: p.name }))}
          value={processTemplateId}
          onChange={setProcessTemplateId}
          placeholder="Choose a timeline template"
          clearable
        />
        <Group justify="flex-end" mt="sm">
          <Button variant="default" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={!siteTypeId}>
            Create
          </Button>
        </Group>
      </Stack>
    </Modal>
  )
}

function ProjectDetail({
  project,
  siteTypes,
  processes,
  onRename,
  onChangeStatus,
  onChangeProcess,
  onDataChange,
  onDelete,
  onOpenProcess,
}: {
  project: Project
  siteTypes: { id: string; name: string }[]
  processes: { id: string; name: string; siteTypeId: string | null }[]
  onRename: (v: string) => Promise<void> | void
  onChangeStatus: (s: ProjectStatus) => void
  onChangeProcess: (id: string | null) => void
  onDataChange: (data: Record<string, string>) => Promise<void> | void
  onDelete: () => void
  onOpenProcess: () => void
}) {
  const filteredProcesses = processes.filter(
    (p) => !p.siteTypeId || p.siteTypeId === project.siteTypeId,
  )

  const [name, setName] = useState(project.name)
  useEffect(() => setName(project.name), [project.id, project.name])
  const nameDirty = name !== project.name

  const countries = useAppStore((s) => s.countries)
  const allProjects = useAppStore((s) => s.projects)
  const dataKeys = useMemo(() => Object.keys(project.data), [project.data])

  const generateProjectName = (typeId: string | null) => {
    if (!typeId) return ''
    const siteType = siteTypes.find((s) => s.id === typeId)
    if (!siteType) return ''
    const projectsOfType = allProjects.filter((p) => p.siteTypeId === typeId)
    const nextNumber = projectsOfType.length + 1
    return `${siteType.name} #${nextNumber}`
  }

  const commitField = (key: string, value: string) => {
    if ((project.data[key] ?? '') === value) return
    const finalValue = key === 'PROJECT_NAME' && !value.trim() ? generateProjectName(project.siteTypeId) : value
    void onDataChange({ ...project.data, [key]: finalValue })
  }

  const removeField = (key: string) => {
    const next = { ...project.data }
    delete next[key]
    void onDataChange(next)
  }

  return (
    <Stack style={{ height: '100%' }}>
      <Group>
        <TextInput
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && nameDirty) void onRename(name)
          }}
          style={{ flex: 1 }}
        />
        <Button onClick={() => nameDirty && void onRename(name)} disabled={!nameDirty}>
          Save
        </Button>
        <Select
          data={STATUSES.map((s) => ({ value: s.value, label: s.label }))}
          value={project.status}
          onChange={(v) => v && onChangeStatus(v as ProjectStatus)}
          w={140}
        />
        <Button leftSection={<IconRoute size={16} />} onClick={onOpenProcess}>
          Open process
        </Button>
        <ActionIcon color="red" variant="light" size="lg" onClick={onDelete}>
          <IconTrash size={16} />
        </ActionIcon>
      </Group>

      <Group>
        <Text size="sm" c="dimmed">
          Site type:
        </Text>
        <Badge variant="light">
          {siteTypes.find((s) => s.id === project.siteTypeId)?.name ?? 'None'}
        </Badge>
        <Select
          placeholder="Process template"
          data={filteredProcesses.map((p) => ({ value: p.id, label: p.name }))}
          value={project.processTemplateId}
          onChange={onChangeProcess}
          clearable
          size="xs"
          w={240}
        />
      </Group>

      <Title order={5} mt="md">
        Project data
      </Title>
      <Text size="xs" c="dimmed">
        Fields fill in automatically as you complete timeline steps. You can also add custom
        fields manually.
      </Text>

      <Stack gap={10} style={{ overflow: 'auto', flex: 1 }}>

        {dataKeys.length === 0 && (
          <Text c="dimmed" size="sm">
            No data yet. Run the project process to fill placeholders.
          </Text>
        )}
        {dataKeys.map((k) => {
          if (k === 'PROJECT_NAME') return null
          const mask = maskForKey(k, project.data, countries)
          const value = project.data[k] ?? ''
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
          return (
            <Group key={k} gap={6} align="flex-end">
              {mask ? (
                <MaskedInput
                  label={k}
                  mask={mask}
                  value={value}
                  onCommit={(v) => commitField(k, v)}
                  style={{ flex: 1 }}
                  rightSection={copyIcon}
                />
              ) : (
                <BufferedTextInput
                  label={k}
                  value={value}
                  onCommit={(v) => commitField(k, v)}
                  style={{ flex: 1 }}
                  rightSection={copyIcon}
                />
              )}
              <ActionIcon variant="subtle" color="red" onClick={() => removeField(k)} mb={4}>
                <IconTrash size={14} />
              </ActionIcon>
            </Group>
          )
        })}
        <AddCustomKey onAdd={(k) => commitField(k, '')} />
      </Stack>
    </Stack>
  )
}

function AddCustomKey({ onAdd }: { onAdd: (key: string) => void }) {
  const [val, setVal] = useState('')
  return (
    <Group align="flex-end">
      <TextInput
        label="Add custom field"
        placeholder="e.g. PROXY"
        value={val}
        onChange={(e) => setVal(e.currentTarget.value)}
        style={{ flex: 1 }}
      />
      <Button
        variant="light"
        onClick={() => {
          const trimmed = val.trim()
          if (!trimmed) return
          onAdd(trimmed)
          setVal('')
        }}
      >
        Add
      </Button>
    </Group>
  )
}
