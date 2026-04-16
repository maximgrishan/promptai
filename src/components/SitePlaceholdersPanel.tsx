import { Card, Select, Stack, Text, Textarea, TextInput, Title } from '@mantine/core'

import type { Site, TemplateKey } from '../types/models'

interface SitePlaceholdersPanelProps {
  site: Site | null
  keys: TemplateKey[]
  onChange: (placeholderId: string, value: string) => void
}

const RESERVED_PLACEHOLDERS = new Set(['domain', 'sphere'])

export function SitePlaceholdersPanel({ site, keys, onChange }: SitePlaceholdersPanelProps) {
  if (!site) {
    return (
      <Card withBorder radius="lg" padding="xl">
        <Text ta="center" c="dimmed">
          Выберите сайт, чтобы редактировать плейсхолдеры.
        </Text>
      </Card>
    )
  }

  const editableKeys = keys.filter((key) => !RESERVED_PLACEHOLDERS.has(key.id))

  const renderField = (key: TemplateKey) => {
    const value = site.placeholders[key.id] ?? ''

    if (key.type === 'textarea') {
      return (
        <Textarea
          key={key.id}
          label={key.label}
          autosize
          minRows={3}
          value={value}
          onChange={(event) => onChange(key.id, event.currentTarget.value)}
        />
      )
    }

    if (key.type === 'select') {
      return (
        <Select
          key={key.id}
          label={key.label}
          data={(key.options ?? []).map((option) => ({ value: option, label: option }))}
          allowDeselect
          placeholder="Выберите значение"
          value={value || null}
          onChange={(next) => onChange(key.id, next ?? '')}
        />
      )
    }

    return (
      <TextInput
        key={key.id}
        label={key.label}
        value={value}
        onChange={(event) => onChange(key.id, event.currentTarget.value)}
      />
    )
  }

  return (
    <Card withBorder radius="lg" padding="xl">
      <Stack gap="md">
        <div>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Переменные
          </Text>
          <Title order={4} c="dark.7">
            Значения плейсхолдеров
          </Title>
        </div>
        {editableKeys.length === 0 ? (
          <Text c="dimmed">Создайте ключи на вкладке «Промпты», чтобы управлять плейсхолдерами.</Text>
        ) : (
          <Stack gap="md">{editableKeys.map((key) => renderField(key))}</Stack>
        )}
      </Stack>
    </Card>
  )
}
