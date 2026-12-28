import type { ReactNode } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Toaster } from '@/components/ui/toast'

/**
 * The component layer is local shadcn/ui-style primitives (Radix + Tailwind v4).
 * Palette, radii, spacing, motion and shadows all live as CSS variables in
 * `src/styles/app.css`; light/dark is switched on `<html data-theme>`.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider delayDuration={250} skipDelayDuration={300}>
      {children}
      <Toaster />
    </TooltipProvider>
  )
}
