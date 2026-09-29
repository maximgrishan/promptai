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
import type { ChecklistTemplate, Country, LoginGeneratorTemplate, Placeholder, SiteType } from '../types/domain'
import { AiSettingsPanel } from './settings/AiSettingsPanel'
import { CursorBuildPanel } from './settings/CursorBuildPanel'

const sections = [
  { to: '/settings/site-types', label: 'Site Types' },
  { to: '/settings/placeholders', label: 'Placeholders' },
  { to: '/settings/countries', label: 'Countries' },
  { to: '/settings/checklists', label: 'Checklists' },
  { to: '/settings/password-generator', label: 'Password Generator' },
  { to: '/settings/proxy-generator', label: 'Proxy Generator' },
  { to: '/settings/login-generator', label: 'Login Generator' },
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

      <nav className={layout.settingsTabs}>
        {sections.map((s) => (
          <NavLink
            key={s.to}
            to={s.to}
            className={({ isActive }) =>
              `${layout.settingsTab} ${isActive ? layout.settingsTabActive : ''}`
            }
          >
            {s.label}
          </NavLink>
        ))}
      </nav>

      <div className={`${layout.panel} ${layout.settingsBody}`}>
        <div className={layout.panelScroll}>
          <Routes>
            <Route path="/" element={<Navigate to="site-types" replace />} />
            <Route path="site-types" element={<SiteTypesPanel />} />
            <Route path="placeholders" element={<PlaceholdersPanel />} />
            <Route path="countries" element={<CountriesPanel />} />
            <Route path="checklists" element={<ChecklistsPanel />} />
            <Route path="password-generator" element={<PasswordGeneratorPanel />} />
            <Route path="proxy-generator" element={<ProxyGeneratorPanel />} />
            <Route path="login-generator" element={<LoginGeneratorPanel />} />
            <Route path="ai" element={<AiSettingsPanel />} />
            <Route path="cursor-build" element={<CursorBuildPanel />} />
            <Route path="*" element={<SectionRedirect />} />
          </Routes>
        </div>
      </div>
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
    <Stack className={layout.settingsContent} gap="lg">
      <p className={layout.settingsLead}>
        Each project needs a site type to bind prompts and processes.
      </p>
      <Group align="flex-end">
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
    <Stack className={layout.settingsContent} gap="lg">
      <p className={layout.settingsLead}>
        Project-scoped placeholders are filled per-project (e.g., <code>**DOMAIN**</code>) and
        substitute into all prompts. Prompt-scoped ones are intended as inline custom keys.
      </p>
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
          size="sm"
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && void save()}
        />
      </Table.Td>
      <Table.Td>
        <TextInput
          size="sm"
          value={description}
          onChange={(e) => setDescription(e.currentTarget.value)}
          onKeyDown={(e) => e.key === 'Enter' && void save()}
        />
      </Table.Td>
      <Table.Td>
        <Select
          size="sm"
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
    countryCode: '',
    phoneFormat: '',
    zipFormat: '',
    city: '',
  })

  const handleAdd = async () => {
    if (!draft.name.trim()) return
    await add(draft)
    setDraft({ name: '', countryCode: '', phoneFormat: '', zipFormat: '', city: '' })
  }

  return (
    <Stack className={layout.settingsContent} gap="lg">
      <p className={layout.settingsLead}>
        Country presets (phone, zip, city, proxy country code). Used as autofill in Data Form steps.
      </p>
      <Group align="flex-end" wrap="wrap">
        <TextInput
          label="Country"
          placeholder="Latvia"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.currentTarget.value })}
        />
        <TextInput
          label="Code"
          placeholder="lv"
          w={90}
          value={draft.countryCode}
          onChange={(e) => setDraft({ ...draft, countryCode: e.currentTarget.value.toLowerCase() })}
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
              <Table.Th>Code</Table.Th>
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
    draft.countryCode !== item.countryCode ||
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
          size="sm"
          value={draft.name}
          onChange={(e) => setDraft({ ...draft, name: e.currentTarget.value })}
          onKeyDown={onEnter}
        />
      </Table.Td>
      <Table.Td>
        <TextInput
          size="sm"
          value={draft.countryCode}
          onChange={(e) => setDraft({ ...draft, countryCode: e.currentTarget.value.toLowerCase() })}
          onKeyDown={onEnter}
        />
      </Table.Td>
      <Table.Td>
        <TextInput
          size="sm"
          value={draft.phoneFormat}
          onChange={(e) => setDraft({ ...draft, phoneFormat: e.currentTarget.value })}
          onKeyDown={onEnter}
        />
      </Table.Td>
      <Table.Td>
        <TextInput
          size="sm"
          value={draft.zipFormat}
          onChange={(e) => setDraft({ ...draft, zipFormat: e.currentTarget.value })}
          onKeyDown={onEnter}
        />
      </Table.Td>
      <Table.Td>
        <TextInput
          size="sm"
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
    <div className={layout.split} style={{ minHeight: '100%' }}>
      <div>
        <div className={layout.panelHeader}>
          <span className={layout.panelTitle}>Templates</span>
          <Tooltip label="New checklist">
            <ActionIcon
              variant="light"
              size="xl"
              onClick={async () => {
                const c = await add({
                  name: 'New checklist',
                  siteTypeId: null,
                  items: ['New item'],
                })
                setSelected(c.id)
              }}
            >
              <IconPlus size={18} />
            </ActionIcon>
          </Tooltip>
        </div>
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
      </div>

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
        <div className={layout.emptyState}>
          Select or create a checklist template.
        </div>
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
      <Group align="flex-end" wrap="nowrap">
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
        <Button disabled={!dirty} onClick={() => void save()}>
          Save
        </Button>
        <ActionIcon color="red" variant="light" size="lg" onClick={onDelete}>
          <IconTrash size={18} />
        </ActionIcon>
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
    <Stack className={layout.settingsContent} gap="lg">
      <p className={layout.settingsLead}>
        Defaults for generated passwords in Data Form steps.
      </p>
      <TextInput
        label="Password length"
        type="number"
        min="1"
        max="128"
        value={length}
        onChange={(e) => setLength(e.currentTarget.value)}
        placeholder="16"
        maw={200}
      />
      <Stack gap="xs">
        <Text size="sm" fw={600}>
          Character types
        </Text>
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
      <div>
        <Button onClick={handleSave} leftSection={<IconDeviceFloppy size={16} />}>
          Save
        </Button>
      </div>
    </Stack>
  )
}

function ProxyGeneratorPanel() {
  const settings = useAppStore((s) => s.proxyGeneratorSettings)
  const updateSettings = useAppStore((s) => s.updateProxyGeneratorSettings)
  const [template, setTemplate] = useState(settings.template)
  const [length, setLength] = useState(String(settings.length))
  const [useUppercase, setUseUppercase] = useState(settings.useUppercase)
  const [useLowercase, setUseLowercase] = useState(settings.useLowercase)
  const [useNumbers, setUseNumbers] = useState(settings.useNumbers)
  const [useSymbols, setUseSymbols] = useState(settings.useSymbols)
  const [requireExclamation, setRequireExclamation] = useState(settings.requireExclamation)

  const handleSave = async () => {
    await updateSettings({
      template: template.trim(),
      length: Math.max(1, Math.min(128, parseInt(length) || 8)),
      useUppercase,
      useLowercase,
      useNumbers,
      useSymbols,
      requireExclamation,
    })
    notifications.show({ color: 'green', message: 'Proxy generator settings saved' })
  }

  return (
    <Stack className={layout.settingsContent} gap="lg">
      <p className={layout.settingsLead}>
        Template for Proxy fields in Data Form. Use {'{COUNTRY}'} for the country code from Settings
        → Countries and {'{SESSION}'} for the generated session id.
      </p>
      <Textarea
        label="Proxy template"
        autosize
        minRows={3}
        value={template}
        onChange={(e) => setTemplate(e.currentTarget.value)}
        styles={{ input: { fontFamily: 'monospace', fontSize: 13 } }}
      />
      <TextInput
        label="Session length"
        type="number"
        min="1"
        max="128"
        value={length}
        onChange={(e) => setLength(e.currentTarget.value)}
        placeholder="8"
        maw={200}
      />
      <Stack gap="xs">
        <Text size="sm" fw={600}>
          Session character types
        </Text>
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
          label="Require exclamation mark (!)"
          checked={requireExclamation}
          onChange={(e) => setRequireExclamation(e.currentTarget.checked)}
        />
      </Stack>
      <div>
        <Button onClick={handleSave} leftSection={<IconDeviceFloppy size={16} />}>
          Save
        </Button>
      </div>
    </Stack>
  )
}

function LoginGeneratorPanel() {
  const settings = useAppStore((s) => s.loginGeneratorSettings)
  const updateSettings = useAppStore((s) => s.updateLoginGeneratorSettings)
  const [templates, setTemplates] = useState<LoginGeneratorTemplate[]>(settings.templates)

  const updateTemplate = (id: string, patch: Partial<LoginGeneratorTemplate>) => {
    setTemplates((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)))
  }

  const handleSave = async () => {
    const next = templates
      .map((t) => ({
        ...t,
        name: t.name.trim(),
        pattern: t.pattern.trim(),
      }))
      .filter((t) => t.pattern)
    await updateSettings({ templates: next })
    setTemplates(next)
    notifications.show({ color: 'green', message: 'Login generator settings saved' })
  }

  return (
    <Stack className={layout.settingsContent} gap="lg">
      <p className={layout.settingsLead}>
        Templates for Login fields in Data Form. Tokens use project data keys. Generated value is
        transliterated to latin and lowercased.
        <br />
        {'{FIRST_NAME}'} full value · {'{FIRST_NAME:1}'} first character · {'{LAST_NAME:3}'} first 3
        characters · {'{YEAR:-2}'} last 2 characters · {'{BIRTHDATE|year}'} year from a date ·{' '}
        {'{BIRTHDATE|year:-2}'} last 2 digits of that year.
      </p>
      <Stack gap="sm">
        {templates.map((t, i) => (
          <Group key={t.id} gap={6} align="flex-end" wrap="nowrap">
            <TextInput
              label={i === 0 ? 'Name' : undefined}
              placeholder="Name"
              value={t.name}
              onChange={(e) => updateTemplate(t.id, { name: e.currentTarget.value })}
              w={220}
            />
            <TextInput
              label={i === 0 ? 'Pattern' : undefined}
              placeholder="{FIRST_NAME:1}{LAST_NAME}{YEAR:-2}"
              value={t.pattern}
              onChange={(e) => updateTemplate(t.id, { pattern: e.currentTarget.value })}
              style={{ flex: 1 }}
              styles={{ input: { fontFamily: 'monospace', fontSize: 13 } }}
            />
            <ActionIcon
              variant="subtle"
              color="red"
              onClick={() => setTemplates((prev) => prev.filter((x) => x.id !== t.id))}
              disabled={templates.length <= 1}
            >
              <IconTrash size={16} />
            </ActionIcon>
          </Group>
        ))}
      </Stack>
      <Group>
        <Button
          variant="subtle"
          leftSection={<IconPlus size={14} />}
          onClick={() =>
            setTemplates((prev) => [
              ...prev,
              {
                id: crypto.randomUUID(),
                name: `Template ${prev.length + 1}`,
                pattern: '{FIRST_NAME:1}{LAST_NAME}{YEAR:-2}',
              },
            ])
          }
        >
          Add template
        </Button>
        <Button onClick={() => void handleSave()} leftSection={<IconDeviceFloppy size={16} />}>
          Save
        </Button>
      </Group>
    </Stack>
  )
}
