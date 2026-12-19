// A very small client-side router: the app has a handful of routes and needs
// no dependency for them. Navigation state (never personal data) may carry a
// note such as the job title that led to an occupation.
import { useEffect, useSyncExternalStore, type AnchorHTMLAttributes, type MouseEvent } from 'react'

export interface NavState {
  fromTitle?: string
  strippedSeniority?: boolean
}

const listeners = new Set<() => void>()
const notify = () => listeners.forEach((l) => l())
if (typeof window !== 'undefined') window.addEventListener('popstate', notify)

function subscribe(l: () => void) {
  listeners.add(l)
  return () => listeners.delete(l)
}
const snapshot = () => window.location.pathname + window.location.search

export function useLocation(): { path: string; search: URLSearchParams; state: NavState | null } {
  const href = useSyncExternalStore(subscribe, snapshot, () => '/')
  const url = new URL(href, 'https://local.invalid')
  return { path: url.pathname, search: url.searchParams, state: (history.state as NavState | null) ?? null }
}

export function navigate(to: string, opts: { replace?: boolean; state?: NavState } = {}) {
  if (opts.replace) history.replaceState(opts.state ?? null, '', to)
  else history.pushState(opts.state ?? null, '', to)
  notify()
  const hash = to.split('#')[1]
  if (!hash) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior })
}

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; state?: NavState }

/** Internal link that navigates without a page load; modified clicks behave normally. */
export function Link({ href, state, onClick, ...rest }: LinkProps) {
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    if (rest.target && rest.target !== '_self') return
    e.preventDefault()
    navigate(href, { state })
  }
  return <a href={href} onClick={handle} {...rest} />
}

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title
  }, [title])
}

/** Moves focus to the page's main heading after a route change, for screen readers. */
export function useFocusOnRoute(ref: React.RefObject<HTMLElement | null>, key: string) {
  useEffect(() => {
    if (!ref.current) return
    if (document.activeElement && document.activeElement !== document.body) {
      const tag = document.activeElement.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
    }
    ref.current.focus({ preventScroll: true })
  }, [key, ref])
}
