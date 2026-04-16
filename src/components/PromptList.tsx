import {
  ActionIcon,
  Badge,
  Button,
  Group,
  Paper,
  ScrollArea,
  Stack,
  Text,
  Title,
} from '@mantine/core'
import { IconCopyPlus, IconTrash } from '@tabler/icons-react'
import type { PromptTemplate } from '../types/models'

interface PromptListProps {
  prompts: PromptTemplate[]
  selectedId: string | null
  onSelect: (id: string) => void
  onAdd: () => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
}

export function PromptList({
  prompts,
  selectedId,
  onSelect,
  onAdd,
  onDuplicate,
  onDelete,
}: PromptListProps) {
  return (
    <Stack gap="lg" h="100%">
      <Group justify="space-between" align="flex-start">
        <div>
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            Промпты
          </Text>
          <Title order={4} c="dark.7">
            Библиотека
          </Title>
        </div>
        <Button onClick={onAdd} leftSection="+">
          Добавить
        </Button>
      </Group>

      {prompts.length === 0 ? (
        <Paper withBorder radius="md" p="lg" ta="center">
          <Text c="dimmed">Здесь пока пусто. Создайте первый промпт.</Text>
        </Paper>
      ) : (
        <ScrollArea h="calc(100vh - 200px)" type="always">
          <Stack gap="sm" pr="xs">
            {prompts.map((prompt) => {
              const active = selectedId === prompt.id
              return (
                <Paper
                  key={prompt.id}
                  withBorder
                  radius="md"
                  p="md"
                  onClick={() => onSelect(prompt.id)}
                  style={{
                    borderColor: active ? 'var(--mantine-color-teal-5)' : undefined,
                    cursor: 'pointer',
                  }}
                >
                  <Group justify="space-between" align="flex-start" wrap="nowrap">
                    <div>
                      <Text fw={600} c="dark.7">
                        {prompt.title}
                      </Text>
                      <Badge variant="light" color="gray" mt={4} c="dark.6">
                        {prompt.category || 'Без категории'}
                      </Badge>
                    </div>
                    <Group gap="xs">
                      <ActionIcon
                        variant="light"
                        color="blue"
                        aria-label="Дублировать"
                        onClick={(event) => {
                          event.stopPropagation()
                          onDuplicate(prompt.id)
                        }}
                      >
                        <IconCopyPlus size={16} />
                      </ActionIcon>
                      <ActionIcon
                        variant="light"
                        color="red"
                        aria-label="Удалить"
                        onClick={(event) => {
                          event.stopPropagation()
                          onDelete(prompt.id)
                        }}
                      >
                        <IconTrash size={16} />
                      </ActionIcon>
                    </Group>
                  </Group>
                </Paper>
              )
            })}
          </Stack>
        </ScrollArea>
      )}
    </Stack>
  )
}
