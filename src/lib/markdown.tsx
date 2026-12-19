// A small, safe Markdown renderer for the repository's own documents. It builds
// React elements (never raw HTML) and supports what the docs use: headings,
// paragraphs, lists, tables, code, block quotes, emphasis and links.
import type { ReactNode } from 'react'
import { Link } from './router'
import { REPO_URL } from './urls'

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[`*_]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

function href(url: string): { kind: 'internal' | 'external' | 'anchor'; url: string } {
  if (url.startsWith('#')) return { kind: 'anchor', url }
  if (/^https?:\/\//.test(url)) return { kind: 'external', url }
  if (url.startsWith('/')) return { kind: 'internal', url }
  if (/^(METHODOLOGY|DATA_SOURCES)\.md(#.*)?$/.test(url)) {
    const [file, hash] = url.split('#')
    return { kind: 'internal', url: (file === 'METHODOLOGY.md' ? '/methodology' : '/sources') + (hash ? `#${hash}` : '') }
  }
  return { kind: 'external', url: `${REPO_URL}/blob/main/${url.replace(/^\.\//, '')}` }
}

function inline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = []
  // Emphasis needs a delimiter that is not inside a word, so "O*NET" stays as written.
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|((?<![\p{L}\p{N}*])\*(?=[^*\s])[^*]*?[^*\s]\*(?![\p{L}\p{N}*]))|(\[[^\]]+\]\([^)\s]+\))/gu
  let last = 0
  let m: RegExpExecArray | null
  let i = 0
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index))
    const tok = m[0]
    const k = `${keyBase}-${i++}`
    if (m[1]) out.push(<code key={k}>{tok.slice(1, -1)}</code>)
    else if (m[2]) out.push(<strong key={k}>{inline(tok.slice(2, -2), k)}</strong>)
    else if (m[3]) out.push(<em key={k}>{inline(tok.slice(1, -1), k)}</em>)
    else {
      const lm = tok.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)!
      const h = href(lm[2])
      const children = inline(lm[1], k)
      out.push(
        h.kind === 'internal' ? (
          <Link key={k} href={h.url}>
            {children}
          </Link>
        ) : h.kind === 'anchor' ? (
          <a key={k} href={h.url}>
            {children}
          </a>
        ) : (
          <a key={k} href={h.url} target="_blank" rel="noopener">
            {children}
          </a>
        ),
      )
    }
    last = m.index + tok.length
  }
  if (last < text.length) out.push(text.slice(last))
  return out
}

/** Cell text without inline markdown, for labels. */
const plain = (c: string) =>
  c
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[*_`]/g, '')
    .trim()

const cells = (row: string) =>
  row
    .trim()
    .replace(/^\||\|$/g, '')
    .split('|')
    .map((c) => c.trim())

export function renderMarkdown(src: string): ReactNode[] {
  const lines = src.replace(/\r\n/g, '\n').split('\n')
  const out: ReactNode[] = []
  let i = 0
  let k = 0
  const key = () => `md-${k++}`
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i++
      continue
    }
    const h = line.match(/^(#{1,4})\s+(.*)$/)
    if (h) {
      const level = h[1].length
      const text = h[2].trim()
      const id = slugify(text)
      const kids = inline(text, id)
      out.push(
        level === 1 ? <h1 key={key()} id={id}>{kids}</h1> : level === 2 ? <h2 key={key()} id={id}>{kids}</h2> : <h3 key={key()} id={id}>{kids}</h3>,
      )
      i++
      continue
    }
    if (line.startsWith('```')) {
      const body: string[] = []
      i++
      while (i < lines.length && !lines[i].startsWith('```')) body.push(lines[i++])
      i++
      // Focusable, so keyboard users can scroll a long line sideways.
      out.push(
        <pre key={key()} tabIndex={0} aria-label="Code example">
          <code>{body.join('\n')}</code>
        </pre>,
      )
      continue
    }
    if (/^\s*\|/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const head = cells(line)
      i += 2
      const rows: string[][] = []
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]))
      const kb = key()
      out.push(
        // A named, focusable region, so keyboard users can scroll a wide table.
        <div className="table-wrap" key={kb} role="region" tabIndex={0} aria-label={`Table: ${head.map(plain).join(', ')}`}>
          <table>
            <thead>
              <tr>
                {head.map((c, j) => (
                  <th key={j} scope="col">
                    {inline(c, `${kb}-h${j}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, ri) => (
                <tr key={ri}>
                  {r.map((c, j) => (
                    <td key={j}>{inline(c, `${kb}-${ri}-${j}`)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      )
      continue
    }
    if (/^>\s?/.test(line)) {
      const body: string[] = []
      while (i < lines.length && /^>\s?/.test(lines[i])) body.push(lines[i++].replace(/^>\s?/, ''))
      const kb = key()
      out.push(<blockquote key={kb}>{inline(body.join(' '), kb)}</blockquote>)
      continue
    }
    const list = line.match(/^(\s*)([-*]|\d+\.)\s+/)
    if (list) {
      const ordered = /\d/.test(list[2])
      const items: string[] = []
      while (i < lines.length && /^(\s*)([-*]|\d+\.)\s+/.test(lines[i])) {
        let item = lines[i].replace(/^(\s*)([-*]|\d+\.)\s+/, '')
        i++
        while (i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^(\s*)([-*]|\d+\.)\s+/.test(lines[i])) item += ` ${lines[i++].trim()}`
        items.push(item)
      }
      const kb = key()
      const lis = items.map((t, j) => <li key={j}>{inline(t, `${kb}-${j}`)}</li>)
      out.push(ordered ? <ol key={kb}>{lis}</ol> : <ul key={kb}>{lis}</ul>)
      continue
    }
    if (/^-{3,}$/.test(line.trim())) {
      out.push(<hr key={key()} className="my-8 border-rule" />)
      i++
      continue
    }
    const para: string[] = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|```|>|\s*\||(\s*)([-*]|\d+\.)\s+)/.test(lines[i])
    )
      para.push(lines[i++].trim())
    const kb = key()
    out.push(<p key={kb}>{inline(para.join(' '), kb)}</p>)
  }
  return out
}
