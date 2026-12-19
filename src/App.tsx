import { lazy, Suspense } from 'react'
import { SiteFooter, SiteHeader } from './components/Chrome'
import { useLocation } from './lib/router'
import Home from './pages/Home'

const Result = lazy(() => import('./pages/Result'))
const Compare = lazy(() => import('./pages/Compare'))
const Doc = lazy(() => import('./pages/Doc'))
const NotFound = lazy(() => import('./pages/NotFound'))

function Page() {
  const { path } = useLocation()
  let m: RegExpMatchArray | null
  if (path === '/' || path === '/index.html') return <Home />
  if ((m = path.match(/^\/o\/([a-z0-9-]+)\/?$/))) return <Result key={m[1]} slug={m[1]} cc={null} />
  if ((m = path.match(/^\/o\/([a-z0-9-]+)\/([A-Za-z]{2})\/?$/))) return <Result slug={m[1]} cc={m[2]} />
  if (path === '/compare' || path === '/compare/') return <Compare />
  if (path === '/methodology' || path === '/methodology/') return <Doc doc="methodology" />
  if (path === '/sources' || path === '/sources/') return <Doc doc="sources" />
  return <NotFound />
}

export default function App() {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <Suspense fallback={<main id="main" className="min-h-[60vh]" aria-busy="true" />}>
        <Page />
      </Suspense>
      <SiteFooter />
    </>
  )
}
