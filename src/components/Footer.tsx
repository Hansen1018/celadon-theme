import { Trans, useTranslation } from 'react-i18next'
import { GithubOutlined } from '@ant-design/icons'
import { adapter, useStore } from '@/app/store'

export function Footer() {
  const { t } = useTranslation()
  const note = useStore((s) => s.settings.footerNote)

  return (
    <footer className="mt-24 border-t border-line">
      <div className="wrap flex flex-col gap-6 pt-10 pb-8 md:flex-row md:items-start md:justify-between">
        <div className="space-y-2 text-[13px] leading-relaxed text-muted">
          {note && <p className="text-ink">{note}</p>}
          <p>
            <Trans
              i18nKey="app.poweredBy"
              components={{
                link: (
                  <a className="text-ink underline-offset-4 hover:underline" href={adapter.poweredBy.url} target="_blank" rel="noreferrer">
                    {adapter.poweredBy.name}
                  </a>
                ),
              }}
            />
            <span className="mx-2 text-faint">·</span>
            <a
              className="underline-offset-4 hover:text-ink hover:underline"
              href="https://github.com/Hansen1018/celadon-theme"
              target="_blank"
              rel="noreferrer"
            >
              <GithubOutlined className="mr-1.5" />
              {t('app.theme', { version: `v${__CELADON_VERSION__}` })}
            </a>
          </p>
        </div>
        <p className="text-[12px] text-muted">
          <Trans
            i18nKey="app.productBy"
            components={{
              link: (
                <a className="text-ink underline-offset-4 hover:underline" href="https://github.com/Hansen1018" target="_blank" rel="noreferrer">
                  Hansen1018
                </a>
              ),
            }}
          />
          <span className="mx-2 text-faint">·</span>
          <a className="underline-offset-4 hover:text-ink hover:underline" href="https://github.com/foru17/zool-theme" target="_blank" rel="noreferrer">
            zool-theme
          </a>
        </p>
      </div>
    </footer>
  )
}
