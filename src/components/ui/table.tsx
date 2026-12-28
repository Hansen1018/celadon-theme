import { forwardRef, type HTMLAttributes, type TableHTMLAttributes, type TdHTMLAttributes, type ThHTMLAttributes } from 'react'
import { cn } from './utils'

interface TableProps extends TableHTMLAttributes<HTMLTableElement> {
  containerClassName?: string
}

export const Table = forwardRef<HTMLTableElement, TableProps>(function Table(
  { className, containerClassName, children, ...props },
  ref,
) {
  return (
    <div className={cn('scroll-x w-full overflow-x-auto', containerClassName)}>
      <table ref={ref} className={cn('w-full border-collapse text-left', className)} {...props}>
        {children}
      </table>
    </div>
  )
})

export function TableHeader({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn('border-b border-line bg-wash/45', className)} {...props} />
}

export function TableBody({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('divide-y divide-line/75', className)} {...props} />
}

export function TableRow({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn('transition-colors hover:bg-wash/55', className)} {...props} />
}

export const TableHead = forwardRef<HTMLTableCellElement, ThHTMLAttributes<HTMLTableCellElement>>(function TableHead(
  { className, ...props },
  ref,
) {
  return (
    <th
      ref={ref}
      scope="col"
      className={cn(
        'h-11 px-4 align-middle text-[10.5px] font-medium tracking-[0.09em] text-muted uppercase',
        className,
      )}
      {...props}
    />
  )
})

export const TableCell = forwardRef<HTMLTableCellElement, TdHTMLAttributes<HTMLTableCellElement>>(function TableCell(
  { className, ...props },
  ref,
) {
  return <td ref={ref} className={cn('px-4 align-middle', className)} {...props} />
})
