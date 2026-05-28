import { useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useParams } from 'react-router-dom'
import {
  ActionIcon,
  Button,
  Checkbox,
  Group,
  Stack,
  Table,
  Text,
  TextInput,
  Textarea,
  Select,
  Modal,
  Tooltip,
} from '@mantine/core'
import { IconDeviceFloppy, IconPlus, IconTrash, IconEdit } from '@tabler/icons-react'
import { useAppStore } from '../store/useAppStore'
import layout from '../components/PageLayout.module.css'
import { notifications } from '@mantine/notifications'
import type { ChecklistTemplate, Country, Placeholder, SiteType } from '../types/domain'
import { AiSettingsPanel } from './settings/AiSettingsPanel'
import { CursorBuildPanel } from './settings/CursorBuildPanel'

const sections = [
  { to: '/settings/site-types', label: 'Site Types' },
  { to: '/settings/placeholders', label: 'Placeholders' },
  { to: '/settings/countries', label: 'Countries' },
  { to: '/settings/checklists', label: 'Checklists' },
  { to: '/settings/password-generator', label: 'Password Generator' },
  { to: '/settings/ai', label: 'AI' },
  { to: '/settings/cursor-build', label: 'Cursor build' },
]

export function SettingsPage() {
  return (
    <>
      <div className={layout.pageHeader}>
        <div>
          <h2 className={layout.pageTitle}>Settings</h2>
          <div className={layout.pageSubtitle}>
            Manage reusable building blocks for your projects.
          </div>
        </div>
      </div>

      <Group gap={6} mb="lg">
        {sections.map((s) => (
          <NavLink
            key={s.to}
            to={s.to}
            style={({ isActive }) => ({
              padding: '8px 14px',
              borderRadius: 10,
              fontSize: 13,
              fontWeight: 500,
              textDecoration: 'none',
              color: isActive ? 'var(--text-primary)' : 'var(--text-secondary)',
              background: isActive ? 'var(--accent-soft)' : 'var(--bg-card)',
              border: '1px solid var(--border-subtle)',
            })}
          >
            {s.label}
          </NavLink>
        ))}
      </Group>

      <Routes>
        <Route path="/" element={<Navigate to="site-types" replace />} />
        <Route path="site-types" element={<SiteTypesPanel />} />
        <Route path="placeholders" element={<PlaceholdersPanel />} />
        <Route path="countries" element={<CountriesPanel />} />
        <Route path="checklists" element={<ChecklistsPanel />} />
        <Route path="password-generator" element={<PasswordGeneratorPanel />} />
        <Route path="ai" element={<AiSettingsPanel />} />
        <Route path="cursor-build" element={<CursorBuildPanel />} />
        <Route path="*" element={<SectionRedirect />} />
      </Routes>
    </>
  )
}

function SectionRedirect() {
  const { section } = useParams()
  if (section && sections.find((s) => s.to.endsWith(section))) return null
  return <Navigate to="/settings/site-types" replace />
}

// ----------------------------------------- Site Types
function SiteTypesPanel() {
  const siteTypes = useAppStore((s) => s.siteTypes)
  const addSiteType = useAppStore((s) => s.addSiteType)
  const updateSiteType = useAppStore((s) => s.updateSiteType)
  const removeSiteType = useAppStore((s) => s.removeSiteType)
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<SiteType | null>(null)

  const handleAdd = async () => {
    if (!name.trim()) return
    try {
      await addSiteType(name.trim())
      setName('')
    } catch (e: any) {
      notifications.show({ color: 'red', message: e?.message ?? 'Error' })
    }
  }

  return (
    <Stack maw={720}>
      <Group>
        <TextInput
          placeholder="e.g. Online Courses"
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
          style={{ flex: 1 }}
        />
        <Button leftSection={<IconPlus size={16} />} onClick={handleAdd}>
          Add site type
        </Button>
      </Group>

      {siteTypes.length === 0 ? (
        <Text c="dimmed" size="sm">
          No site types yet. Each project needs a site type to bind prompts and processes.
        </Text>
      ) : (
        <Table withTableBorder withColumnBorders={false} highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
              <Table.Th style={{ width: 100 }} />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {siteTypes.map((st) => (
              <Table.Tr key={st.id}>
                <Table.Td>{st.name}</Table.Td>
                <Table.Td>
                  <Group gap={4} justify="flex-end">
                    <ActionIcon variant="subtle" onClick={() => setEditing(st)}>
                      <IconEdit size={16} />
                    </ActionIcon>
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      onClick={() => {
                        if (confirm(`Delete site type "${st.name}"?`)) {
                          void removeSiteType(st.id)
                        }
                      }}
                    >
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}

      <Modal
        opened={!!editing}
        onClose={() => setEditing(null)}
        title="Edit site type"
        size="lg"
      >
        {editing && (
          <SiteTypeEditForm
            initial={editing}
            onSave={async (patch) => {
              await updateSiteType(editing.id, patch)
              setEditing(null)
            }}
          />
        )}
      </Modal>
    </Stack>
  )
}

function SiteTypeEditForm({
  initial,
  onSave,
}: {
  initial: SiteType
  onSave: (patch: Partial<SiteType>) => Promise<void> | void
}) {
  const [name, setName] = useState(initial.name)
  const [tpl, setTpl] = useState(initial.recordsTemplate ?? '')
  const dirty = name.trim() !== initial.name || tpl !== (initial.recordsTemplate ?? '')
  return (
    <Stack>
      <TextInput
        label="Name"
        value={name}
        onChange={(e) => setName(e.currentTarget.value)}
        autoFocus
      />
      <Textarea
        label="Records template"
        description="Free-form text shown on the Process page. Use **NAME** placeholders to inject project data (e.g. **DOMAIN**, **PASSWORD**)."
        autosize
        minRows={6}
        value={tpl}
        onChange={(e) => setTpl(e.currentTarget.value)}
        styles={{ input: { fontFamily: 'monospace' } }}
      />
      <Group justify="flex-end">
        <Button
          disabled={!dirty || !name.trim()}
          onClick={() => onSave({ name: name.trim(), recordsTemplate: tpl })}
        >
          Save
        </Button>
      </Group>
    </Stack>
  )
}

// ----------------------------------------- Placeholders
function PlaceholdersPanel() {
  const placeholders = useAppStore((s) => s.placeholders)
  const add = useAppStore((s) => s.addPlaceholder)
  const update = useAppStore((s) => s.updatePlaceholder)
  const remove = useAppStore((s) => s.removePlaceholder)
  const [draft, setDraft] = useState<Omit<Placeholder, 'id'>>({
    name: '',
    description: '',
    scope: 'project',
  })

  const handleAdd = async () => {
    if (!draft.name.trim()) return
    try {
      await add({ ...draft, name: draft.name.trim() })
      setDraft({ name: '', description: '', scope: 'project' })
    } catch (e: any) {
      notifications.show({ color: 'red', message: e?.message ?? 'Error' })
    }
  }

  return (
    <Stack maw={820}>
      <Text size="sm" c="dimmed">
        Project-scoped placeholders are filled per-project (e.g., <code>**DOMAIN**</code>) and
        substitute into all prompts. Prompt-scoped ones are intended as inline custom keys.
      </Text>
      <Group align="flex-end">
        <TextInput
          label="Name"
          placeholder="DOMAIN"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.currentTarget.value })}
          style={{ flex: 1 }}
        />
        <TextInput
          label="Description"
          placeholder="Domain of the site"
          value={draft.description}
          onChange={(e) => setDraft({ ...draft, description: e.currentTarget.value })}
          style={{ flex: 1.5 }}
        />
        <Select
          label="Scope"
          data={[
            { value: 'project', label: 'Project' },
            { value: 'prompt', label: 'Prompt' },
          ]}
          value={draft.scope}
          onChange={(v) => setDraft({ ...draft, scope: (v as Placeholder['scope']) ?? 'project' })}
          w={140}
        />
        <Button leftSection={<IconPlus size={16} />} onClick={handleAdd}>
          Add
        </Button>
      </Group>

      {placeholders.length === 0 ? (
        <Text c="dimmed" size="sm">
          No placeholders yet.
        </Text>
      ) : (
        <Table withTableBorder highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
              <Table.Th>Description</Table.Th>
              <Table.Th>Scope</Table.Th>
              <Table.Th style={{ width: 60 }} />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {placeholders.map((p) => (
              <PlaceholderRow key={p.id} item={p} onUpdate={update} onRemove={remove} />
            ))}
          </Table.Tbody>
        </Table>
      )}
    </Stack>
  )
}

function PlaceholderRow({
  item,
  onUpdate,
  onRemove,
}: {
  item: Placeholder
  onUpdate: (id: string, patch: Partial<Placeholder>) => Promise<void> | void
  onRemove: (id: string) => Promise<void> | void
}) {
  const [name, setName] = useState(item.name)
  const [description, setDescription] = useState(item.description)
  const [scope, setScope] = useState<Placeholder['scope']>(item.scope)

  useEffect(() => {
    setName(item.name)
    setDescription(item.description)
    setScope(item.scope)
  }, [item.id, item.name, item.description, item.scope])

  const dirty = name !== item.name || description !== item.description || scope !== item.scope

  const save = async () => {
    if (!dirty) return
    try {
      await onUpdate(item.id, { name, description, scope })
    } catch (e: any) {
      notifications.show({ color: 'red', message: e?.message ?? 'Save failed' })
    }
  }

  return (
    <Table.Tr>
      <Table.Td>
        <TextInput
          variant="unstyled"
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && void save()}
        />
      </Table.Td>
      <Table.Td>
        <TextInput
          variant="unstyled"
          value={description}
          onChange={(e) => setDescription(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && void save()}
        />
      </Table.Td>
      <Table.Td>
        <Select
          variant="unstyled"
          data={[
            { value: 'project', label: 'Project' },
            { value: 'prompt', label: 'Prompt' },
          ]}
          value={scope}
          onChange={(v) => v && setScope(v as Placeholder['scope'])}
        />
      </Table.Td>
      <Table.Td>
        <Group gap={4} justify="flex-end">
          <Tooltip label="Save">
            <ActionIcon variant="subtle" disabled={!dirty} onClick={() => void save()}>
              <IconDeviceFloppy size={16} />
            </ActionIcon>
          </Tooltip>
          <ActionIcon variant="subtle" color="red" onClick={() => void onRemove(item.id)}>
            <IconTrash size={16} />
          </ActionIcon>
        </Group>
      </Table.Td>
    </Table.Tr>
  )
}

// ----------------------------------------- Countries
function CountriesPanel() {
  const countries = useAppStore((s) => s.countries)
  const add = useAppStore((s) => s.addCountry)
  const update = useAppStore((s) => s.updateCountry)
  const remove = useAppStore((s) => s.removeCountry)
  const [draft, setDraft] = useState<Omit<Country, 'id'>>({
    name: '',
    phoneFormat: '',
    zipFormat: '',
    city: '',
  })

  const handleAdd = async () => {
    if (!draft.name.trim()) return
    await add(draft)
    setDraft({ name: '', phoneFormat: '', zipFormat: '', city: '' })
  }

  return (
    <Stack>
      <Text size="sm" c="dimmed">
        Manage country presets (phone format, zip, city). Used as autofill in Data Form steps.
      </Text>
      <Group align="flex-end" wrap="wrap">
        <TextInput
          label="Country"
          placeholder="Latvia"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.currentTarget.value })}
        />
        <TextInput
          label="Phone format"
          placeholder="+371 2* *** ***"
          w={200}
          value={draft.phoneFormat}
          onChange={(e) => setDraft({ ...draft, phoneFormat: e.currentTarget.value })}
        />
        <TextInput
          label="Zip"
          placeholder="LV-****"
          w={120}
          value={draft.zipFormat}
          onChange={(e) => setDraft({ ...draft, zipFormat: e.currentTarget.value })}
        />
        <TextInput
          label="City"
          placeholder="Riga"
          w={140}
          value={draft.city}
          onChange={(e) => setDraft({ ...draft, city: e.currentTarget.value })}
        />
        <Button leftSection={<IconPlus size={16} />} onClick={handleAdd}>
          Add
        </Button>
      </Group>

      {countries.length === 0 ? (
        <Text c="dimmed" size="sm">
          No countries yet.
        </Text>
      ) : (
        <Table withTableBorder highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Country</Table.Th>
              <Table.Th>Phone</Table.Th>
              <Table.Th>Zip</Table.Th>
              <Table.Th>City</Table.Th>
              <Table.Th style={{ width: 60 }} />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {countries.map((c) => (
              <CountryRow key={c.id} item={c} onUpdate={update} onRemove={remove} />
            ))}
          </Table.Tbody>
        </Table>
      )}
    </Stack>
  )
}

function CountryRow({
  item,
  onUpdate,
  onRemove,
}: {
  item: Country
  onUpdate: (id: string, patch: Partial<Country>) => Promise<void> | void
  onRemove: (id: string) => Promise<void> | void
}) {
  const [draft, setDraft] = useState<Country>(item)
  useEffect(() => setDraft(item), [item])

  const dirty =
    draft.name !== item.name ||
    draft.phoneFormat !== item.phoneFormat ||
    draft.zipFormat !== item.zipFormat ||
    draft.city !== item.city

  const save = async () => {
    if (!dirty) return
    try {
      await onUpdate(item.id, draft)
    } catch (e: any) {
      notifications.show({ color: 'red', message: e?.message ?? 'Save failed' })
    }
  }

  const onEnter = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') void save()
  }

  return (
    <Table.Tr>
      <Table.Td>
        <TextInput
          variant="unstyled"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.currentTarget.value })}
          onKeyDown={onEnter}
        />
      </Table.Td>
      <Table.Td>
        <TextInput
          variant="unstyled"
          value={draft.phoneFormat}
          onChange={(e) => setDraft({ ...draft, phoneFormat: e.currentTarget.value })}
          onKeyDown={onEnter}
        />
      </Table.Td>
      <Table.Td>
        <TextInput
          variant="unstyled"
          value={draft.zipFormat}
          onChange={(e) => setDraft({ ...draft, zipFormat: e.currentTarget.value })}
          onKeyDown={onEnter}
        />
      </Table.Td>
      <Table.Td>
        <TextInput
          variant="unstyled"
          value={draft.city}
          onChange={(e) => setDraft({ ...draft, city: e.currentTarget.value })}
          onKeyDown={onEnter}
        />
      </Table.Td>
      <Table.Td>
        <Group gap={4} justify="flex-end">
          <Tooltip label="Save">
            <ActionIcon variant="subtle" disabled={!dirty} onClick={() => void save()}>
              <IconDeviceFloppy size={16} />
            </ActionIcon>
          </Tooltip>
          <ActionIcon variant="subtle" color="red" onClick={() => void onRemove(item.id)}>
            <IconTrash size={16} />
          </ActionIcon>
        </Group>
      </Table.Td>
    </Table.Tr>
  )
}

// ----------------------------------------- Checklists
function ChecklistsPanel() {
  const checklists = useAppStore((s) => s.checklists)
  const siteTypes = useAppStore((s) => s.siteTypes)
  const add = useAppStore((s) => s.addChecklist)
  const update = useAppStore((s) => s.updateChecklist)
  const remove = useAppStore((s) => s.removeChecklist)
  const [selected, setSelected] = useState<string | null>(null)

  const current = checklists.find((c) => c.id === selected) ?? null

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 16 }}>
      <Stack>
        <Group justify="space-between">
          <Text size="sm" fw={600}>
            Templates
          </Text>
          <Tooltip label="New checklist">
            <ActionIcon
              onClick={async () => {
                const c = await add({
                  name: 'New checklist',
                  siteTypeId: null,
                  items: ['New item'],
                })
                setSelected(c.id)
              }}
            >
              <IconPlus size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
        <Stack gap={4}>
          {checklists.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`${layout.itemRow} ${selected === c.id ? layout.itemRowActive : ''}`}
              onClick={() => setSelected(c.id)}
            >
              <div className={layout.itemMain}>
                <div className={layout.itemTitle}>{c.name}</div>
                <div className={layout.itemMeta}>{c.items.length} items</div>
              </div>
            </button>
          ))}
        </Stack>
      </Stack>

      {current ? (
        <ChecklistEditor
          key={current.id}
          item={current}
          siteTypes={siteTypes}
          onUpdate={(patch) => update(current.id, patch)}
          onDelete={async () => {
            if (confirm(`Delete "${current.name}"?`)) {
              await remove(current.id)
              setSelected(null)
            }
          }}
        />
      ) : (
        <Text c="dimmed" size="sm">
          Select or create a checklist template.
        </Text>
      )}
    </div>
  )
}

function ChecklistEditor({
  item,
  siteTypes,
  onUpdate,
  onDelete,
}: {
  item: ChecklistTemplate
  siteTypes: SiteType[]
  onUpdate: (patch: Partial<ChecklistTemplate>) => Promise<void> | void
  onDelete: () => void
}) {
  const [name, setName] = useState(item.name)
  const [items, setItems] = useState(item.items.join('\n'))

  useEffect(() => {
    setName(item.name)
    setItems(item.items.join('\n'))
  }, [item.id, item.name, item.items])

  const itemsArr = items.split('\n').map((s) => s.trim()).filter(Boolean)
  const dirty =
    name !== item.name || itemsArr.join('\n') !== item.items.join('\n')

  const save = async () => {
    if (!dirty) return
    try {
      await onUpdate({ name, items: itemsArr })
    } catch (e: any) {
      notifications.show({ color: 'red', message: e?.message ?? 'Save failed' })
    }
  }

  return (
    <Stack>
      <Group>
        <TextInput
          label="Name"
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && void save()}
          style={{ flex: 1 }}
        />
        <Select
          label="Site type"
          data={[{ value: '', label: 'Any' }, ...siteTypes.map((s) => ({ value: s.id, label: s.name }))]}
          value={item.siteTypeId ?? ''}
          onChange={(v) => onUpdate({ siteTypeId: v || null })}
          w={200}
        />
        <Button mt={22} disabled={!dirty} onClick={() => void save()}>
          Save
        </Button>
        <Button color="red" variant="light" mt={22} onClick={onDelete}>
          Delete
        </Button>
      </Group>
      <Textarea
        label="Items (one per line)"
        autosize
        minRows={6}
        value={items}
        onChange={(e) => setItems(e.currentTarget.value)}
      />
    </Stack>
  )
}

// ----------------------------------------- Password Generator
function PasswordGeneratorPanel() {
  const settings = useAppStore((s) => s.passwordGeneratorSettings)
  const updateSettings = useAppStore((s) => s.updatePasswordGeneratorSettings)
  const [length, setLength] = useState(String(settings.length))
  const [useUppercase, setUseUppercase] = useState(settings.useUppercase)
  const [useLowercase, setUseLowercase] = useState(settings.useLowercase)
  const [useNumbers, setUseNumbers] = useState(settings.useNumbers)
  const [useSymbols, setUseSymbols] = useState(settings.useSymbols)
  const [requireExclamation, setRequireExclamation] = useState(settings.requireExclamation)

  const handleSave = async () => {
    await updateSettings({
      length: Math.max(1, Math.min(128, parseInt(length) || 16)),
      useUppercase,
      useLowercase,
      useNumbers,
      useSymbols,
      requireExclamation,
    })
    notifications.show({ color: 'green', message: 'Password generator settings saved' })
  }

  return (
    <Stack gap="lg">
      <div style={{ maxWidth: 200 }}>
        <Text fw={500} mb="sm">
          Password Length
        </Text>
        <TextInput
          type="number"
          min="1"
          max="128"
          value={length}
          onChange={(e) => setLength(e.currentTarget.value)}
          placeholder="16"
        />
      </div>

      <div>
        <Text fw={500} mb="sm">
          Character Types
        </Text>
        <Stack gap="xs">
          <Checkbox
            label="Uppercase (A-Z)"
            checked={useUppercase}
            onChange={(e) => setUseUppercase(e.currentTarget.checked)}
          />
          <Checkbox
            label="Lowercase (a-z)"
            checked={useLowercase}
            onChange={(e) => setUseLowercase(e.currentTarget.checked)}
          />
          <Checkbox
            label="Numbers (0-9)"
            checked={useNumbers}
            onChange={(e) => setUseNumbers(e.currentTarget.checked)}
          />
          <Checkbox
            label="Symbols (!@#$%^&*)"
            checked={useSymbols}
            onChange={(e) => setUseSymbols(e.currentTarget.checked)}
          />
          <Checkbox
            label='Require exclamation mark (!)'
            checked={requireExclamation}
            onChange={(e) => setRequireExclamation(e.currentTarget.checked)}
          />
        </Stack>
      </div>

      <div>
        <Button onClick={handleSave} leftSection={<IconDeviceFloppy size={14} />}>
          Save Settings
        </Button>
      </div>
    </Stack>
  )
}
