/// <reference types="vite/client" />

declare const __CELADON_TARGET__: 'komari' | 'nezha' | 'demo'
declare const __CELADON_VERSION__: string

interface Window {
  /** Nezha runtime configuration, see targets/nezha/config.js. */
  CeladonConfig?: Record<string, unknown>
}
