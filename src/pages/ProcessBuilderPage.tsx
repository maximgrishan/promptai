import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ActionIcon,
  Button,
  Group,
  Select,
  Stack,
  Text,
  TextInput,
  Title,
} from '@mantine/core'
import { IconPlus, IconTrash } from '@tabler/icons-react'
import { useAppStore } from '../store/useAppStore'
import layout from '../components/PageLayout.module.css'
import { StepEditor } from '../components/StepEditor'
import { notifications } from '@mantine/notifications'
import type { ProcessStep } from '../types/domain'

export function ProcessBuilderPage() {
  const navigate = useNavigate()
  const { processId } = useParams()
  const processes = useAppStore((s) => s.processes)
  const siteTypes = useAppStore((s) => s.siteTypes)
  const prompts = useAppStore((s) => s.prompts)
  const checklists = useAppStore((s) => s.checklists)
  const addProcess = useAppStore((s) => s.addProcess)
  const updateProcess = useAppStore((s) => s.updateProcess)
  const updateProcessSteps = useAppStore((s) => s.updateProcessSteps)
  const removeProcess = useAppStore((s) => s.removeProcess)

  const selected = processes.find((p) => p.id === processId) ?? null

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
          <div className={layout.panelHeader}>
            <span className={layout.panelTitle}>Templates</span>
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
        </div>

        <div className={layout.panel}>
          {selected ? (
            <ProcessDetail
              key={selected.id}
              selected={selected}
              siteTypes={siteTypes}
              prompts={prompts}
              checklists={checklists}
              updateProcess={updateProcess}
              updateProcessSteps={updateProcessSteps}
              removeProcess={removeProcess}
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
          )}
        </div>
      </div>
    </>
  )
}

type ProcessDetailProps = {
  selected: ReturnType<typeof useAppStore.getState>['processes'][number]
  siteTypes: ReturnType<typeof useAppStore.getState>['siteTypes']
  prompts: ReturnType<typeof useAppStore.getState>['prompts']
  checklists: ReturnType<typeof useAppStore.getState>['checklists']
  updateProcess: ReturnType<typeof useAppStore.getState>['updateProcess']
  updateProcessSteps: ReturnType<typeof useAppStore.getState>['updateProcessSteps']
  removeProcess: ReturnType<typeof useAppStore.getState>['removeProcess']
  onDeleted: () => void
}

function ProcessDetail({
  selected,
  siteTypes,
  prompts,
  checklists,
  updateProcess,
  updateProcessSteps,
  removeProcess,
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

function countSteps(steps: ProcessStep[]): number {
  let n = steps.length
  for (const s of steps) {
    if (s.type === 'branch') {
      for (const o of s.options) n += countSteps(o.steps)
    }
  }
  return n
}
