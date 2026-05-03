import { notifications } from '@mantine/notifications'

export function notifySaved(message = 'Saved') {
  notifications.show({
    color: 'teal',
    message,
    autoClose: 1400,
    withBorder: true,
  })
}

export function notifyError(err: unknown, fallback = 'Operation failed') {
  const msg = (err as any)?.message ?? fallback
  notifications.show({
    color: 'red',
    title: 'Error',
    message: String(msg),
    autoClose: 5000,
    withBorder: true,
  })
  // eslint-disable-next-line no-console
  console.error(err)
}

export async function withNotify<T>(
  op: () => Promise<T>,
  successMessage: string | null = 'Saved',
): Promise<T> {
  try {
    const res = await op()
    if (successMessage) notifySaved(successMessage)
    return res
  } catch (e) {
    notifyError(e)
    throw e
  }
}
