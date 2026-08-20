import { useState, type FormEvent } from 'react'
import { Button, PasswordInput } from '@mantine/core'
import { IconMoon, IconSun } from '@tabler/icons-react'
import { supabase } from '../lib/supabaseClient'
import { useAppColorScheme } from '../AppThemeProvider'
import shell from '../AppShell.module.css'
import styles from './LoginPage.module.css'

type FormProps = {
  onDone: () => void
  submitLabel?: string
}

export function UpdatePasswordForm({ onDone, submitLabel = 'Save password' }: FormProps) {
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match')
      return
    }
    setSubmitting(true)
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message)
        return
      }
      onDone()
    } catch (err: any) {
      setError(err?.message ?? 'Failed to update password')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={(e) => void onSubmit(e)}>
      <PasswordInput
        label="New password"
        autoComplete="new-password"
        required
        value={password}
        onChange={(e) => setPassword(e.currentTarget.value)}
        mb="sm"
      />
      <PasswordInput
        label="Confirm password"
        autoComplete="new-password"
        required
        value={confirm}
        onChange={(e) => setConfirm(e.currentTarget.value)}
        mb="md"
      />
      {error && (
        <p style={{ color: 'var(--danger)', fontSize: 13, margin: '0 0 12px' }}>{error}</p>
      )}
      <Button type="submit" fullWidth loading={submitting}>
        {submitLabel}
      </Button>
    </form>
  )
}

type PageProps = {
  onDone: () => void
  title?: string
  hint?: string
}

export function UpdatePasswordPage({
  onDone,
  title = 'Set new password',
  hint = 'Choose a new password for your account.',
}: PageProps) {
  return (
    <div className={styles.wrap}>
      <ThemeButton />
      <div className={styles.card}>
        <div className={styles.brand}>
          <div className={styles.brandMark}>P</div>
          <span className={styles.title}>ProAIPrompt</span>
        </div>
        <p className={styles.hint}>{hint}</p>
        <p style={{ margin: '0 0 16px', fontSize: 15, fontWeight: 600, color: 'var(--text-primary)' }}>
          {title}
        </p>
        <UpdatePasswordForm onDone={onDone} />
      </div>
    </div>
  )
}

function ThemeButton() {
  const { scheme, toggle } = useAppColorScheme()
  const dark = scheme === 'dark'
  return (
    <button type="button" className={`${shell.themeToggle} ${styles.theme}`} onClick={toggle}>
      <span>{dark ? 'Light' : 'Dark'}</span>
      {dark ? <IconSun size={16} stroke={1.6} /> : <IconMoon size={16} stroke={1.6} />}
    </button>
  )
}
