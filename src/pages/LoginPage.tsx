import { useState, type FormEvent } from 'react'
import { Button, PasswordInput, TextInput } from '@mantine/core'
import { IconMoon, IconSun } from '@tabler/icons-react'
import { supabase } from '../lib/supabaseClient'
import { useAppColorScheme } from '../AppThemeProvider'
import shell from '../AppShell.module.css'
import styles from './LoginPage.module.css'

export function LoginPage() {
  const [mode, setMode] = useState<'signin' | 'forgot'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const onSignIn = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setSubmitting(true)
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (signInError) setError(signInError.message)
    } catch (err: any) {
      setError(err?.message ?? 'Sign in failed')
    } finally {
      setSubmitting(false)
    }
  }

  const onForgot = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setInfo(null)
    setSubmitting(true)
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/`,
      })
      if (resetError) {
        setError(resetError.message)
        return
      }
      setInfo('Check your email for the reset link.')
    } catch (err: any) {
      setError(err?.message ?? 'Failed to send reset email')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className={styles.wrap}>
      <ThemeButton />
      <div className={styles.card}>
        <div className={styles.brand}>
          <div className={styles.brandMark}>P</div>
          <span className={styles.title}>ProAIPrompt</span>
        </div>
        <p className={styles.hint}>
          {mode === 'signin' ? 'Sign in to open the workspace.' : 'We will email you a reset link.'}
        </p>
        {mode === 'signin' ? (
          <form onSubmit={(e) => void onSignIn(e)}>
            <TextInput
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.currentTarget.value)}
              mb="sm"
            />
            <PasswordInput
              label="Password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.currentTarget.value)}
              mb="md"
            />
            {error && (
              <p style={{ color: 'var(--danger)', fontSize: 13, margin: '0 0 12px' }}>{error}</p>
            )}
            <Button type="submit" fullWidth loading={submitting}>
              Sign in
            </Button>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={() => {
                setMode('forgot')
                setError(null)
                setInfo(null)
              }}
            >
              Forgot password?
            </button>
          </form>
        ) : (
          <form onSubmit={(e) => void onForgot(e)}>
            <TextInput
              label="Email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.currentTarget.value)}
              mb="md"
            />
            {error && (
              <p style={{ color: 'var(--danger)', fontSize: 13, margin: '0 0 12px' }}>{error}</p>
            )}
            {info && (
              <p style={{ color: 'var(--success)', fontSize: 13, margin: '0 0 12px' }}>{info}</p>
            )}
            <Button type="submit" fullWidth loading={submitting}>
              Send reset link
            </Button>
            <button
              type="button"
              className={styles.linkBtn}
              onClick={() => {
                setMode('signin')
                setError(null)
                setInfo(null)
              }}
            >
              Back to sign in
            </button>
          </form>
        )}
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
