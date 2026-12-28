import type { CSSProperties } from 'react'
import { Toaster as SonnerToaster, toast } from 'sonner'
import { useScheme } from '@/app/prefs'

export { toast }

export function Toaster() {
  const scheme = useScheme()
  return (
    <SonnerToaster
      theme={scheme}
      position="bottom-right"
      closeButton
      toastOptions={{
        classNames: {
          toast:
            'font-sans !rounded-2xl !border !border-line !bg-surface !text-ink !shadow-pop !text-[13px]',
          description: '!text-muted',
          actionButton: '!rounded-full !bg-ink !text-paper',
          cancelButton: '!rounded-full !bg-wash !text-ink',
          closeButton: '!border-line !bg-surface !text-muted hover:!text-ink',
        },
      }}
      style={
        {
          '--normal-bg': 'var(--surface)',
          '--normal-text': 'var(--ink)',
          '--normal-border': 'var(--line)',
          '--border-radius': '16px',
        } as CSSProperties
      }
    />
  )
}
