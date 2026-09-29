import { useEffect, useState } from 'react'
import { ActionIcon, Button, Group, Select, Stack, Textarea, TextInput } from '@mantine/core'
import { IconDeviceFloppy, IconPlus, IconTrash } from '@tabler/icons-react'
import { notifications } from '@mantine/notifications'
import { useAppStore } from '../../store/useAppStore'
import type { CursorBuildRules, CursorBuildTemplate } from '../../types/domain'
import layout from '../../components/PageLayout.module.css'

type Draft = CursorBuildTemplate & { rules: string }

function toDrafts(stored: CursorBuildRules): Draft[] {
  return stored.templates.map((template) => ({
    ...template,
    rules: stored.rules[template.id] ?? '',
  }))
}

export function CursorBuildPanel() {
  const siteTypes = useAppStore((s) => s.siteTypes)
  const cursorBuildRules = useAppStore((s) => s.cursorBuildRules)
  const updateCursorBuildRules = useAppStore((s) => s.updateCursorBuildRules)
  const [drafts, setDrafts] = useState<Draft[] | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [newSiteTypeId, setNewSiteTypeId] = useState<string | null>(null)

  useEffect(() => {
    setDrafts((prev) => prev ?? toDrafts(cursorBuildRules))
  }, [cursorBuildRules])

  useEffect(() => {
    if (selectedId || !drafts?.length) return
    setSelectedId(drafts[0].id)
  }, [drafts, selectedId])

  const list = drafts ?? []
  const selected = list.find((t) => t.id === selectedId) ?? null
  const dirty = JSON.stringify(list) !== JSON.stringify(toDrafts(cursorBuildRules))

  const patchSelected = (patch: Partial<Draft>) => {
    if (!selected) return
    setDrafts(list.map((t) => (t.id === selected.id ? { ...t, ...patch } : t)))
  }

  const siteTypeName = (id: string | null) => siteTypes.find((s) => s.id === id)?.name ?? 'Any site type'

  const handleAdd = () => {
    const name = newName.trim()
    if (!name) return
    const id = crypto.randomUUID()
    const next: Draft = {
      id,
      name,
      siteTypeId: newSiteTypeId,
      folder: 'webcopy',
      rules: '',
    }
    setDrafts([...list, next])
    setSelectedId(id)
    setNewName('')
  }

  const handleSave = async () => {
    const templates = list
      .map((t) => ({
        id: t.id,
        name: t.name.trim() || 'Template',
        siteTypeId: t.siteTypeId,
        folder: t.folder.trim() || 'webcopy',
      }))
      .filter((t) => t.name)
    const rules: Record<string, string> = {}
    for (const template of list) rules[template.id] = template.rules
    const saved: CursorBuildRules = { templates, rules }
    try {
      await updateCursorBuildRules(saved)
      setDrafts(toDrafts(saved))
      notifications.show({ color: 'green', message: 'Templates saved' })
    } catch (e: unknown) {
      notifications.show({
        color: 'red',
        message: e instanceof Error ? e.message : 'Failed to save',
      })
    }
  }

  return (
    <Stack className={layout.settingsContent} gap="lg">
      <p className={layout.settingsLead}>
        Create as many templates as you need. Each one has its own rules and is available in the
        Export step. Use <strong>**DOMAIN**</strong>, <strong>**SPHERE**</strong>,{' '}
        <strong>**PROJECT_NAME**</strong> and other project data keys.
      </p>

      <Group align="flex-end" wrap="nowrap">
        <TextInput
          label="New template"
          placeholder="Template name"
          value={newName}
          onChange={(e) => setNewName(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          style={{ flex: 1 }}
        />
        <Select
          label="Site type"
          data={siteTypes.map((s) => ({ value: s.id, label: s.name }))}
          value={newSiteTypeId}
          onChange={setNewSiteTypeId}
          placeholder="Site type"
          clearable
          w={220}
        />
        <Button leftSection={<IconPlus size={16} />} onClick={handleAdd} disabled={!newName.trim()}>
          Add
        </Button>
      </Group>

      {list.length === 0 ? null : (
        <Stack gap={4}>
          {list.map((template) => (
            <Group key={template.id} gap={6} wrap="nowrap">
              <Button
                variant={template.id === selectedId ? 'light' : 'subtle'}
                onClick={() => setSelectedId(template.id)}
                fullWidth
                styles={{
                  label: {
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: 16,
                    width: '100%',
                  },
                }}
              >
                <span>{template.name}</span>
                <span style={{ opacity: 0.7, fontWeight: 400 }}>{siteTypeName(template.siteTypeId)}</span>
              </Button>
              <ActionIcon
                variant="subtle"
                color="red"
                onClick={() => {
                  const next = list.filter((t) => t.id !== template.id)
                  setDrafts(next)
                  if (selectedId === template.id) setSelectedId(next[0]?.id ?? null)
                }}
              >
                <IconTrash size={16} />
              </ActionIcon>
            </Group>
          ))}
        </Stack>
      )}

      {selected && (
        <Stack gap="sm">
          <Group grow align="flex-end">
            <TextInput
              label="Template name"
              value={selected.name}
              onChange={(e) => patchSelected({ name: e.currentTarget.value })}
            />
            <Select
              label="Site type"
              data={siteTypes.map((s) => ({ value: s.id, label: s.name }))}
              value={selected.siteTypeId}
              onChange={(v) => patchSelected({ siteTypeId: v })}
              clearable
            />
          </Group>
          <Textarea
            label="Build rules"
            autosize
            minRows={16}
            value={selected.rules}
            onChange={(e) => patchSelected({ rules: e.currentTarget.value })}
            styles={{ input: { fontFamily: 'monospace', fontSize: 13 } }}
          />
        </Stack>
      )}

      <Group>
        <Button
          leftSection={<IconDeviceFloppy size={16} />}
          disabled={!dirty}
          onClick={() => void handleSave()}
        >
          Save
        </Button>
      </Group>
    </Stack>
  )
}
