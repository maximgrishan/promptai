export interface PasswordGeneratorOptions {
  length: number
  useUppercase: boolean
  useLowercase: boolean
  useNumbers: boolean
  useSymbols: boolean
  requireExclamation: boolean
}

const UPPERCASE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const LOWERCASE = 'abcdefghijklmnopqrstuvwxyz'
const NUMBERS = '0123456789'
const SYMBOLS = '!@#$%^&*()_+-=[]{}|;:,.<>?'

function pickRandom(chars: string): string {
  return chars.charAt(Math.floor(Math.random() * chars.length))
}

function shuffle<T>(items: T[]): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

export function generatePassword(options: PasswordGeneratorOptions): string {
  const pools: string[] = []
  if (options.useUppercase) pools.push(UPPERCASE)
  if (options.useLowercase) pools.push(LOWERCASE)
  if (options.useNumbers) pools.push(NUMBERS)
  if (options.useSymbols) pools.push(SYMBOLS)
  if (!pools.length) pools.push(LOWERCASE)

  const allChars = pools.join('')
  const required: string[] = []

  for (const pool of pools) {
    required.push(pickRandom(pool))
  }

  if (options.requireExclamation) {
    required.push('!')
  }

  const minLength = required.length
  const passwordLength = Math.max(1, options.length, minLength)
  const password: string[] = [...required]

  while (password.length < passwordLength) {
    password.push(pickRandom(allChars))
  }

  return shuffle(password).join('')
}
