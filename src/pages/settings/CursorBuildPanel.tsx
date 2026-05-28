import { useEffect, useState } from 'react'
import { Button, Group, Select, Stack, Text, Textarea, Title } from '@mantine/core'
import { IconDeviceFloppy } from '@tabler/icons-react'
import { notifications } from '@mantine/notifications'
import { useAppStore } from '../../store/useAppStore'
import { CURSOR_BUILD_TEMPLATE_IDS } from '../../types/domain'

const templateOptions = CURSOR_BUILD_TEMPLATE_IDS.map((id) => ({
  value: id,
  label: id,
}))

export function CursorBuildPanel() {
  const cursorBuildRules = useAppStore((s) => s.cursorBuildRules)
  const updateCursorBuildRules = useAppStore((s) => s.updateCursorBuildRules)
  const [templateId, setTemplateId] = useState<string>('webcopy')
  const [text, setText] = useState('')

  useEffect(() => {
    setText(cursorBuildRules[templateId] ?? '')
  }, [templateId, cursorBuildRules])

  const savedText = cursorBuildRules[templateId] ?? ''
  const dirty = text !== savedText

  const handleSave = async () => {
    try {
      await updateCursorBuildRules({ ...cursorBuildRules, [templateId]: text })
      notifications.show({ color: 'green', message: 'Cursor build rules saved' })
    } catch (e: unknown) {
      notifications.show({
        color: 'red',
        message: e instanceof Error ? e.message : 'Failed to save',
      })
    }
  }

  return (
    <Stack maw={900}>
      <div>
        <Title order={4} mb={4}>
          Cursor build rules
        </Title>
        <Text size="sm" c="dimmed">
          Markdown for the agent (written to <code>.cursor/build-rules.md</code> on Prepare when not
          empty). Use <strong>**DOMAIN**</strong>, <strong>**SPHERE**</strong>,{' '}
          <strong>**PROJECT_NAME**</strong>, <strong>**CONTACT_EMAIL**</strong> and other keys from
          project data.
        </Text>
      </div>

      <Select
        label="Site template"
        data={templateOptions}
        value={templateId}
        onChange={(v) => v && setTemplateId(v)}
      />

      <Textarea
        label="Build rules"
        autosize
        minRows={16}
        value={text}
        onChange={(e) => setText(e.currentTarget.value)}
        styles={{ input: { fontFamily: 'monospace', fontSize: 13 } }}
      />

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
