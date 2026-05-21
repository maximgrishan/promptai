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

export function generatePassword(options: PasswordGeneratorOptions): string {
  let chars = ''

  if (options.useUppercase) chars += UPPERCASE
  if (options.useLowercase) chars += LOWERCASE
  if (options.useNumbers) chars += NUMBERS
  if (options.useSymbols) chars += SYMBOLS

  if (!chars) chars = LOWERCASE

  let password = ''
  const passwordLength = Math.max(1, options.length)
  
  if (options.requireExclamation && passwordLength > 0) {
    password = '!'
    for (let i = 1; i < passwordLength; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length))
    }
    password = password.split('').sort(() => Math.random() - 0.5).join('')
  } else {
    for (let i = 0; i < passwordLength; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length))
    }
  }

  return password
}
