import { createElement, Fragment } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { renderMarkdown } from '../../src/lib/markdown'

const html = (md: string) => renderToStaticMarkup(createElement(Fragment, null, ...renderMarkdown(md)))

describe('markdown renderer for the method and sources pages', () => {
  it('leaves the asterisk in O*NET alone', () => {
    const out = html('Career2032 uses the O*NET 31.1 database. O*NET has 93 more codes.')
    expect(out).toContain('O*NET 31.1 database. O*NET has')
    expect(out).not.toContain('<em>')
  })

  it('still renders real emphasis, bold, code and links', () => {
    const out = html('A *Refined Global Index*, **bold**, `code` and [a link](https://example.org).')
    expect(out).toContain('<em>Refined Global Index</em>')
    expect(out).toContain('<strong>bold</strong>')
    expect(out).toContain('<code>code</code>')
    expect(out).toContain('href="https://example.org"')
  })

  it('makes wide tables and code blocks keyboard-scrollable, named regions', () => {
    const out = html('| Mark | Kind |\n| --- | --- |\n| Ring | Projection |\n\n```\nnpm test\n```')
    expect(out).toMatch(/<div class="table-wrap" role="region" tabindex="0" aria-label="Table: Mark, Kind">/)
    expect(out).toMatch(/<pre tabindex="0" aria-label="Code example">/)
  })

  it('renders no raw HTML from the source', () => {
    const out = html('A <script>alert(1)</script> tag.')
    expect(out).not.toContain('<script>')
    expect(out).toContain('&lt;script&gt;')
  })
})
