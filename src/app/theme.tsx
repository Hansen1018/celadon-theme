import type { ReactNode } from 'react'
import { App as AntApp, ConfigProvider, theme as antdTheme } from 'antd'
import enUS from 'antd/locale/en_US'
import jaJP from 'antd/locale/ja_JP'
import zhCN from 'antd/locale/zh_CN'
import zhTW from 'antd/locale/zh_TW'
import { useTranslation } from 'react-i18next'
import { useScheme } from './prefs'

/**
 * Ant Design is the theme's component layer. These two palettes are the only place a
 * component token is set: everything else (Button, Select, Table, Tabs, Modal...) reads
 * from ConfigProvider, so light/dark and the Celadon paper palette stay in one place.
 */
const PALETTE = {
  light: {
    paper: '#fafaf8',
    surface: '#ffffff',
    ink: '#191b1a',
    muted: '#666e68',
    line: '#dde1dc',
    wash: '#eff1ed',
    accent: '#53695a',
  },
  dark: {
    paper: '#1b2523',
    surface: '#23302c',
    ink: '#edf4f0',
    muted: '#a6b7ab',
    line: '#35463f',
    wash: '#2a3833',
    accent: '#b9d0c2',
  },
} as const

const LOCALE = { en: enUS, 'zh-CN': zhCN, 'zh-TW': zhTW, ja: jaJP } as const

export function ThemeProvider({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation()
  const scheme = useScheme()
  const c = PALETTE[scheme]

  return (
    <ConfigProvider
      locale={LOCALE[i18n.language as keyof typeof LOCALE] ?? enUS}
      theme={{
        algorithm: scheme === 'dark' ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
        token: {
          colorPrimary: c.accent,
          colorInfo: c.accent,
          colorLink: c.accent,
          colorBgBase: c.paper,
          colorBgContainer: c.surface,
          colorBgElevated: c.surface,
          colorText: c.ink,
          colorTextSecondary: c.muted,
          colorBorder: c.line,
          colorBorderSecondary: c.line,
          colorFillAlter: c.wash,
          fontFamily:
            "'Inter Variable', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif",
          borderRadius: 8,
          borderRadiusLG: 12,
          controlHeight: 36,
          fontSize: 14,
        },
        components: {
          Button: { borderRadius: 999, defaultShadow: 'none', primaryShadow: 'none' },
          Card: { borderRadiusLG: 14 },
          Segmented: { itemSelectedBg: c.ink, itemSelectedColor: c.paper, trackBg: c.wash },
          Table: { headerBg: 'transparent', headerColor: c.muted, rowHoverBg: c.wash },
          Tabs: { itemSelectedColor: c.ink, inkBarColor: c.ink },
        },
      }}
    >
      <AntApp>{children}</AntApp>
    </ConfigProvider>
  )
}
