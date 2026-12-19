import { useId, useState, type ReactNode } from 'react'
import { Icon } from './Icon'

/** Show/hide region that still prints in full. */
export function Disclosure({
  summary,
  children,
  defaultOpen = false,
  className = '',
}: {
  summary: ReactNode
  children: ReactNode
  defaultOpen?: boolean
  className?: string
}) {
  const [open, setOpen] = useState(defaultOpen)
  const id = useId()
  return (
    <div className={className}>
      <button
        type="button"
        className="linklike inline-flex items-center gap-1 text-[0.9375rem] font-semibold no-underline"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {summary}
        <Icon name="chevron" size={16} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      <div id={id} hidden={!open} data-print-expand="">
        {children}
      </div>
    </div>
  )
}
