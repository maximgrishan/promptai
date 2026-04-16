export const createId = (prefix = 'id'): string => {
  const instance = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined

  if (instance?.randomUUID) {
    return `${prefix}_${instance.randomUUID()}`
  }

  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`
}
