import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { adapter, useStore } from '@/app/store'
import { closeDialog, useDialog } from '@/app/ui'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input, Label, PasswordInput } from '@/components/ui/input'

interface LoginValues {
  username: string
  password: string
  code?: string
}

function LoginForm() {
  const { t } = useTranslation()
  const site = useStore((s) => s.site)
  const siteTitle = useStore((s) => s.settings.siteTitle) || site?.name || ''
  const [needCode, setNeedCode] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ kind: 'error' | 'info' | 'success'; text: string } | null>(null)
  const oauth = site ? adapter.oauthUrl(site) : null

  const submit = async (values: LoginValues) => {
    if (busy) return
    setBusy(true)
    setMessage(null)
    const result = await adapter.login(values.username.trim(), values.password, needCode ? values.code?.trim() : undefined)
    setBusy(false)
    if (result.ok) {
      setMessage({ kind: 'success', text: t('auth.success') })
      window.setTimeout(() => window.location.assign(adapter.adminUrl), 500)
      return
    }
    if (result.reason === 'need2fa') {
      setNeedCode(true)
      setMessage({ kind: 'info', text: t('auth.need2fa') })
    } else {
      setMessage({
        kind: 'error',
        text: result.message && adapter.target === 'demo' ? result.message : t(`auth.${result.reason}`),
      })
    }
  }

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void submit({
      username: String(form.get('username') ?? ''),
      password: String(form.get('password') ?? ''),
      code: needCode ? String(form.get('code') ?? '') : undefined,
    })
  }

  return (
    <div>
      <DialogTitle>{t('auth.title')}</DialogTitle>
      <DialogDescription>{t('auth.subtitle', { site: siteTitle })}</DialogDescription>

      {site?.passwordLogin !== false && (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="login-username">{t('auth.username')}</Label>
            <Input id="login-username" name="username" size="lg" autoComplete="username" autoFocus required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="login-password">{t('auth.password')}</Label>
            <PasswordInput id="login-password" name="password" size="lg" autoComplete="current-password" required />
          </div>
          {needCode && (
            <div className="space-y-1.5">
              <Label htmlFor="login-code">{t('auth.code')}</Label>
              <Input
                id="login-code"
                name="code"
                size="lg"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                autoFocus
                required
              />
            </div>
          )}
          {message && (
            <Alert tone={message.kind === 'error' ? 'error' : message.kind === 'success' ? 'success' : 'info'}>
              {message.text}
            </Alert>
          )}
          <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>
            {busy ? t('auth.submitting') : t('auth.submit')}
          </Button>
        </form>
      )}

      {oauth && (
        <>
          {site?.passwordLogin !== false && (
            <div className="my-5 flex items-center gap-3 text-[11px] tracking-[0.12em] text-muted uppercase">
              <span className="h-px flex-1 bg-line" />
              <span>{t('auth.or')}</span>
              <span className="h-px flex-1 bg-line" />
            </div>
          )}
          <Button variant="outline" size="lg" className="w-full" href={oauth}>
            {t('auth.oauth', {
              provider: site?.oauthProvider ? site.oauthProvider[0].toUpperCase() + site.oauthProvider.slice(1) : 'SSO',
            })}
          </Button>
        </>
      )}
      {adapter.target === 'nezha' && <p className="mt-5 text-[12px] leading-relaxed text-muted">{t('auth.wafHint')}</p>}
    </div>
  )
}

export function LoginDialog() {
  const open = useDialog('login')
  const { t } = useTranslation()
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) closeDialog('login')
      }}
    >
      <DialogContent closeLabel={t('auth.close')} className="p-6 sm:p-7">
        <LoginForm />
      </DialogContent>
    </Dialog>
  )
}
