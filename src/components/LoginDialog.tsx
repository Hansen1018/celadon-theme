import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, Button, Divider, Form, Input, Modal } from 'antd'
import { adapter, useStore } from '@/app/store'
import { closeDialog, useDialog } from '@/app/ui'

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

  return (
    <div className="p-2 sm:p-4">
      <p className="text-[13px] text-muted">{t('auth.subtitle', { site: siteTitle })}</p>

      {site?.passwordLogin !== false && (
        <Form layout="vertical" onFinish={submit} requiredMark={false} className="mt-5">
          <Form.Item name="username" label={t('auth.username')} rules={[{ required: true }]}>
            <Input size="large" autoComplete="username" autoFocus />
          </Form.Item>
          <Form.Item name="password" label={t('auth.password')} rules={[{ required: true }]}>
            <Input.Password size="large" autoComplete="current-password" />
          </Form.Item>
          {needCode && (
            <Form.Item name="code" label={t('auth.code')} rules={[{ required: true }]}>
              <Input size="large" inputMode="numeric" autoComplete="one-time-code" maxLength={8} />
            </Form.Item>
          )}
          {message && (
            <Alert
              className="mb-4"
              type={message.kind}
              message={message.text}
              showIcon
              role={message.kind === 'error' ? 'alert' : 'status'}
            />
          )}
          <Button type="primary" htmlType="submit" block size="large" loading={busy}>
            {busy ? t('auth.submitting') : t('auth.submit')}
          </Button>
        </Form>
      )}

      {oauth && (
        <>
          {site?.passwordLogin !== false && <Divider plain>{t('auth.or')}</Divider>}
          <Button block size="large" href={oauth} className="mt-2">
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
    <Modal
      open={open}
      onCancel={() => closeDialog('login')}
      footer={null}
      width={440}
      title={t('auth.title')}
      destroyOnHidden
    >
      <LoginForm />
    </Modal>
  )
}
