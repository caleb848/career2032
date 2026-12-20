// The two inputs: job title (autocomplete over 45,000+ titles) and country.
// All matching happens in the browser; nothing typed is sent anywhere.
import { useCallback, useDeferredValue, useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { flushSync } from 'react-dom'
import { COUNTRIES, countryByCode, exactCountry, searchCountries } from '../engine/countries'
import { truncateWords } from '../engine/format'
import { generalTitle, resolveQuery, resolveSuggestion, searchRows, type IndexRow, type Resolution, type Suggestion } from '../engine/search'
import type { Country } from '../engine/types'
import { loadIndexCore, loadIndexFull, loadOcc, loadSummaries, type Summaries } from '../lib/data'
import { navigate } from '../lib/router'
import { resultPath } from '../lib/urls'
import { Icon } from './Icon'

/* ---------- index loading ---------- */

let allRows: Promise<IndexRow[]> | null = null
function loadAllRows(): Promise<IndexRow[]> {
  allRows ??= Promise.all([loadIndexCore(), loadIndexFull()]).then(([c, f]) => [...c, ...f])
  allRows.catch(() => (allRows = null))
  return allRows
}

function useSearchData() {
  const [rows, setRows] = useState<IndexRow[] | null>(null)
  const [summaries, setSummaries] = useState<Summaries | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    loadIndexCore()
      .then((r) => live && setRows((prev) => prev ?? r))
      .catch(() => live && setFailed(true))
    loadSummaries()
      .then((s) => live && setSummaries(s))
      .catch(() => live && setFailed(true))
    return () => {
      live = false
    }
  }, [])
  const ensureFull = useCallback(() => {
    const p = loadAllRows()
    p.then((r) => setRows(r)).catch(() => setFailed(true))
    return p
  }, [])
  return { rows, summaries, ensureFull, failed }
}

/* ---------- job title combobox ---------- */

function TitleCombobox({
  value,
  onChange,
  onChoose,
  rows,
  summaries,
  onWantFull,
  error,
  autoFocus,
}: {
  value: string
  onChange: (v: string) => void
  onChoose: (s: Suggestion) => void
  rows: IndexRow[] | null
  summaries: Summaries | null
  onWantFull: () => void
  error: string | null
  autoFocus?: boolean
}) {
  const id = useId()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const query = useDeferredValue(value)
  const result = useMemo(() => (rows && query.trim().length >= 2 ? searchRows(rows, query, 8) : null), [rows, query])
  const items = result?.suggestions ?? []
  const show = open && items.length > 0

  useEffect(() => setActive(-1), [query])

  const choose = (s: Suggestion) => {
    onChange(s.display)
    onChoose(s)
    setOpen(false)
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((a) => Math.min(a + 1, items.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, -1))
    } else if (e.key === 'Enter' && show && active >= 0) {
      e.preventDefault()
      choose(items[active])
    } else if (e.key === 'Escape' && show) {
      e.preventDefault()
      setOpen(false)
    }
  }
  const describe = (s: Suggestion): string => {
    if (!summaries) return ''
    const first = summaries.list[s.occ[0]]
    if (!first) return ''
    if (s.occ.length === 1 || s.strong === 1) {
      const same = first.t.toLowerCase().replace(/s$/, '') === s.display.toLowerCase().replace(/s$/, '')
      return same ? 'O*NET occupation' : first.t
    }
    return `Used in ${s.occ.length} occupations`
  }

  return (
    <div className="relative">
      <label htmlFor={`${id}-input`} className="field-label">
        Job title
      </label>
      <input
        id={`${id}-input`}
        className="field-input"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={show}
        aria-controls={`${id}-list`}
        aria-activedescendant={show && active >= 0 ? `${id}-opt-${active}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : `${id}-hint`}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder="For example, Graphic Designer"
        value={value}
        autoFocus={autoFocus}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
          if (e.target.value.trim().length >= 2) onWantFull()
        }}
        onFocus={() => {
          onWantFull()
          if (value.trim().length >= 2) setOpen(true)
        }}
        onBlur={() => setOpen(false)}
        onKeyDown={onKey}
      />
      <ul id={`${id}-list`} role="listbox" aria-label="Matching job titles" className="listbox" hidden={!show}>
        {items.map((s, i) => (
          <li
            key={s.key}
            id={`${id}-opt-${i}`}
            role="option"
            aria-selected={i === active}
            className="option"
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(i)}
            onClick={() => choose(s)}
          >
            <span className="font-medium text-ink">{s.display}</span>
            <span className="option-sub">{describe(s)}</span>
          </li>
        ))}
      </ul>
      <span className="sr-only" role="status" aria-live="polite">
        {show ? `${items.length} matching job title${items.length === 1 ? '' : 's'}. Use the arrow keys to choose.` : ''}
      </span>
      {error ? (
        <p id={`${id}-err`} className="field-error" role="alert">
          {error}
        </p>
      ) : (
        <p id={`${id}-hint`} className="sr-only">
          Type at least two letters to see matching titles.
        </p>
      )}
    </div>
  )
}

/* ---------- country combobox ---------- */

const NATIONAL_FIRST = ['US', 'CA', 'GB'].map((c) => countryByCode(c)!)

function countryNote(c: Country): string {
  if (c.national) return 'National occupation projections'
  if (c.wefProfile) return 'Global outlook · WEF economy profile'
  return 'Global outlook'
}

export function CountryCombobox({
  country,
  onChange,
  error,
  label = 'Country where you work',
}: {
  country: Country | null
  onChange: (c: Country | null) => void
  error: string | null
  label?: string
}) {
  const id = useId()
  const [text, setText] = useState(country?.name ?? '')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  useEffect(() => {
    if (country) setText(country.name)
  }, [country])
  const items = useMemo(() => {
    const q = text.trim()
    if (!q || (country && q === country.name)) {
      const rest = COUNTRIES.filter((c) => !c.national)
      return [...NATIONAL_FIRST, ...rest]
    }
    return searchCountries(q, 12)
  }, [text, country])
  const show = open && items.length > 0

  const choose = (c: Country) => {
    onChange(c)
    setText(c.name)
    setOpen(false)
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActive((a) => Math.min(a + 1, items.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(a - 1, -1))
    } else if (e.key === 'Enter' && show && active >= 0) {
      e.preventDefault()
      choose(items[active])
    } else if (e.key === 'Enter') {
      // A fully typed name, alias or code counts as a choice. Apply it before the
      // form's own submit runs, so one Enter both chooses and submits.
      const exact = exactCountry(text)
      if (exact && exact.code !== country?.code) flushSync(() => choose(exact))
    } else if (e.key === 'Escape' && show) {
      e.preventDefault()
      setOpen(false)
    }
  }
  const commitTyped = () => {
    setOpen(false)
    const q = text.trim()
    if (!q) {
      onChange(null)
      return
    }
    if (country && q === country.name) return
    const exact = exactCountry(q)
    if (exact) choose(exact)
    else onChange(null)
  }
  useEffect(() => {
    if (!open) return
    document.getElementById(`${id}-opt-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, open, id])

  return (
    <div className="relative">
      <label htmlFor={`${id}-input`} className="field-label">
        {label}
      </label>
      <input
        id={`${id}-input`}
        className="field-input"
        type="text"
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={show}
        aria-controls={`${id}-list`}
        aria-activedescendant={show && active >= 0 ? `${id}-opt-${active}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        autoComplete="off"
        spellCheck={false}
        placeholder="Start typing a country"
        value={text}
        onChange={(e) => {
          setText(e.target.value)
          setActive(-1)
          setOpen(true)
        }}
        onFocus={(e) => {
          e.target.select()
          setOpen(true)
        }}
        onClick={() => setOpen(true)}
        onBlur={commitTyped}
        onKeyDown={onKey}
      />
      <ul id={`${id}-list`} role="listbox" aria-label="Countries" className="listbox" hidden={!show}>
        {items.map((c, i) => (
          <li
            key={c.code}
            id={`${id}-opt-${i}`}
            role="option"
            aria-selected={i === active}
            className="option"
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(i)}
            onClick={() => choose(c)}
          >
            <span className="font-medium text-ink">{c.name}</span>
            <span className="option-sub">{countryNote(c)}</span>
          </li>
        ))}
      </ul>
      {error && (
        <p id={`${id}-err`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

/* ---------- closest-occupation picker ---------- */

function OccupationPicker({
  title,
  exact,
  candidates,
  summaries,
  stripped,
  onPick,
}: {
  title: string
  exact: boolean
  candidates: number[]
  summaries: Summaries
  stripped: string | null
  onPick: (slug: string) => void
}) {
  const [desc, setDesc] = useState<Record<string, string>>({})
  const headingRef = useRef<HTMLHeadingElement>(null)
  const occs = candidates.map((i) => summaries.list[i]).filter(Boolean)
  useEffect(() => {
    headingRef.current?.focus()
    let live = true
    for (const o of occs) {
      loadOcc(o.c)
        .then((d) => live && setDesc((m) => ({ ...m, [o.c]: truncateWords(d.description, 160) })))
        .catch(() => undefined)
    }
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidates.join(',')])
  return (
    <div className="reveal mt-8 border-t border-rule pt-6" role="group" aria-labelledby="picker-heading">
      <h2 id="picker-heading" ref={headingRef} tabIndex={-1} className="text-[1.375rem] leading-snug font-semibold text-ink">
        {exact
          ? `“${title}” is used in more than one occupation. Which is closest to your work?`
          : `No exact match for “${title}”. Which of these is closest to your work?`}
      </h2>
      {stripped && (
        <p className="mt-2 text-[0.9375rem] text-ink-2">
          We set aside “{stripped}”: occupational data describes the occupation as a whole, whatever the seniority.
        </p>
      )}
      <ul className="mt-5 divide-y divide-rule border-y border-rule">
        {occs.map((o) => (
          <li key={o.c}>
            <button
              type="button"
              className="group flex w-full items-start justify-between gap-4 px-1 py-4 text-left transition-colors hover:bg-paper-2"
              onClick={() => onPick(o.s)}
            >
              <span>
                <span className="block font-semibold text-ink group-hover:text-accent-strong">{o.t}</span>
                <span className="mt-0.5 block text-[0.9375rem] text-ink-2">
                  {desc[o.c] ?? <span className="skeleton inline-block h-4 w-64 max-w-full align-middle" />}
                </span>
              </span>
              <Icon name="arrow" className="mt-1 text-accent opacity-70 group-hover:opacity-100" />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-ink-3">Occupations as defined by O*NET 31.1. Choosing one carries only the occupation and country forward.</p>
    </div>
  )
}

/* ---------- the form ---------- */

function strippedWords(text: string): string | null {
  const words = text
    .trim()
    .split(/\s+/)
    .filter((w) => /^(senior|sr\.?|snr\.?|junior|jr\.?|lead|staff|principal|trainee|graduate|apprentice|entry|level|experienced|intern|i{1,3}|iv|v|[1-5])$/i.test(w))
  return words.length ? words.join(' ') : null
}

export interface Resolved {
  slug: string
  country: Country
  fromTitle: string
  strippedSeniority: boolean
}

export function SearchForm({
  initialTitle = '',
  initialCountry = null,
  onResolved,
  submitLabel = 'See the outlook',
  autoFocus,
  layout = 'stack',
}: {
  initialTitle?: string
  initialCountry?: Country | null
  onResolved?: (r: Resolved) => void
  submitLabel?: string
  autoFocus?: boolean
  layout?: 'stack' | 'row'
}) {
  const { rows, summaries, ensureFull, failed } = useSearchData()
  const [title, setTitle] = useState(initialTitle)
  const [chosen, setChosen] = useState<Suggestion | null>(null)
  const [country, setCountry] = useState<Country | null>(initialCountry)
  const [titleError, setTitleError] = useState<string | null>(null)
  const [countryError, setCountryError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [picker, setPicker] = useState<{ title: string; exact: boolean; candidates: number[]; stripped: string | null } | null>(null)

  const finish = (slug: string, c: Country, stripped: boolean) => {
    const r: Resolved = { slug, country: c, fromTitle: title.trim(), strippedSeniority: stripped }
    if (onResolved) onResolved(r)
    else navigate(resultPath(slug, c.code), { state: { fromTitle: r.fromTitle, strippedSeniority: stripped } })
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const t = title.trim()
    setTitleError(t ? null : 'Enter a job title.')
    setCountryError(country ? null : 'Choose the country where you work from the list.')
    if (!t || !country) return
    setBusy(true)
    try {
      const all = await ensureFull()
      const sums = summaries ?? (await loadSummaries())
      let res: Resolution
      let stripped = false
      if (chosen && chosen.display === title) {
        res = resolveSuggestion(chosen)
        stripped = chosen.variant === 'stripped'
      } else {
        // A level or a stage of working life on its own ('Manager', 'Intern')
        // names no occupation: ask for the field rather than guess one.
        const general = generalTitle(t)
        if (general) {
          setPicker(null)
          setTitleError(
            general.kind === 'role'
              ? `“${t}” is used in many different occupations. Add the field you work in, for example “${general.example}”.`
              : `Career2032 looks at occupations rather than career stages. Enter the job you do or are aiming for, for example “${general.example}”.`,
          )
          return
        }
        const found = searchRows(all, t, 8)
        res = resolveQuery(found)
        stripped = found.strippedSeniority
      }
      if (res.kind === 'none') {
        setPicker(null)
        setTitleError(`No match for “${t}”. Check the spelling, or try a broader title such as “Designer” or “Engineer”.`)
      } else if (res.kind === 'direct') {
        setPicker(null)
        finish(sums.list[res.occ].s, country, stripped)
      } else {
        setPicker({
          title: res.exact ? res.title : t,
          exact: res.exact,
          candidates: res.candidates.map((c) => c.occ),
          stripped: stripped ? strippedWords(t) : null,
        })
      }
    } catch {
      setTitleError('The occupation index could not be loaded. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <form onSubmit={submit} noValidate aria-label="Find your occupation">
        <div className={layout === 'row' ? 'grid gap-4 md:grid-cols-[1.25fr_1fr_auto] md:items-start' : 'grid gap-4'}>
          <TitleCombobox
            value={title}
            onChange={(v) => {
              setTitle(v)
              if (chosen && v !== chosen.display) setChosen(null)
              setTitleError(null)
            }}
            onChoose={(s) => {
              setChosen(s)
              setPicker(null)
            }}
            rows={rows}
            summaries={summaries}
            onWantFull={() => void ensureFull()}
            error={titleError}
            autoFocus={autoFocus}
          />
          <CountryCombobox
            country={country}
            onChange={(c) => {
              setCountry(c)
              if (c) setCountryError(null)
            }}
            error={countryError}
          />
          <div className={layout === 'row' ? 'md:pt-[1.875rem]' : ''}>
            <button type="submit" className="btn btn-primary w-full md:w-auto" disabled={busy} aria-busy={busy}>
              {busy ? 'Finding…' : submitLabel}
              {!busy && <Icon name="arrow" size={18} />}
            </button>
          </div>
        </div>
        {failed && (
          <p className="field-error mt-3" role="alert">
            Part of the dataset could not be loaded. Check your connection and reload the page.
          </p>
        )}
      </form>
      {picker && summaries && country && (
        <OccupationPicker
          title={picker.title}
          exact={picker.exact}
          candidates={picker.candidates}
          summaries={summaries}
          stripped={picker.stripped}
          onPick={(slug) => finish(slug, country, !!picker.stripped)}
        />
      )}
    </div>
  )
}
