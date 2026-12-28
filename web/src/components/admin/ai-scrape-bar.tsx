// web/src/components/admin/ai-scrape-bar.tsx
// Balk bovenaan de adminformulieren: vult het formulier met gegevens van een website (via /api/admin/ai-scraper).
// Slaat zelf niets op. Bij gewijzigde velden blijft de oude waarde zichtbaar en terug te zetten.
import { useEffect, useRef, useState } from 'react'
import { Sparkles } from 'lucide-react'
import '@/styles/admin-ai-scraper.css'

type FieldValue = string | boolean
type FormValues = Record<string, FieldValue>

interface ScrapeOption {
  name: string
  detail: string
  url: string | null
}

interface AiScrapeBarProps {
  type: 'school' | 'program' | 'openhouse'
  form: FormValues
  // Velden die de AI kan invullen, met hun label in het formulier
  labels: Record<string, string>
  defaultUrl?: string
  onFill: (values: FormValues) => void
  formatValue?: (key: string, value: FieldValue) => string
}

interface FillResult {
  before: FormValues
  filled: FormValues
  notes: string[]
}

export function AiScrapeBar({ type, form, labels, defaultUrl = '', onFill, formatValue }: AiScrapeBarProps) {
  const [url, setUrl] = useState(defaultUrl)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [options, setOptions] = useState<ScrapeOption[]>([])
  const [result, setResult] = useState<FillResult | null>(null)
  const request = useRef<AbortController | null>(null)
  // Het formulier kan tijdens het lezen nog aangepast zijn: vergelijk met de nieuwste waarden
  const latestForm = useRef(form)
  latestForm.current = form

  // Formulier gesloten tijdens het lezen: antwoord negeren
  useEffect(() => () => request.current?.abort(), [])

  async function scrape(choice?: ScrapeOption) {
    if (loading || !url.trim()) return
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/admin/ai-scraper', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type, url: url.trim(), choice }),
        signal: controller.signal,
      })
      const data = await res.json().catch(() => ({}))
      if (controller.signal.aborted) return
      if (!res.ok) throw new Error(data.error || 'Could not read the website')

      if (data.status === 'choose') {
        setOptions(data.options)
        setResult(null)
        return
      }
      setResult({ before: latestForm.current, filled: data.fields, notes: data.notes ?? [] })
      onFill(data.fields)
    } catch (err) {
      if (controller.signal.aborted) return
      setError(err instanceof Error ? err.message : 'Could not read the website')
      console.error('[admin/ai-scraper] error:', err)
    } finally {
      if (!controller.signal.aborted) setLoading(false)
    }
  }

  function show(key: string, value: FieldValue) {
    if (typeof value === 'boolean') return value ? 'Yes' : 'No'
    return formatValue?.(key, value) ?? value
  }

  const keys = Object.keys(labels)
  const changed = result
    ? keys.filter((k) => k in result.filled && result.before[k] !== '' && result.before[k] !== result.filled[k])
    : []
  const missing = result ? keys.filter((k) => !(k in result.filled)) : []

  return (
    <div className="ai-scrape">
      <label className="form-label ai-scrape-title" htmlFor="field-ai-url">
        <Sparkles size={16} aria-hidden="true" /> Fill in from website with AI
      </label>
      <div className="ai-scrape-row">
        <input
          className="form-input"
          id="field-ai-url"
          type="url"
          placeholder="https://example.sr"
          value={url}
          disabled={loading}
          onChange={(e) => { setUrl(e.target.value); setOptions([]) }}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); scrape() } }}
        />
        <button type="button" className="form-submit-btn" disabled={loading || !url.trim()} onClick={() => scrape()}>
          {loading ? 'Reading...' : 'Fill in'}
        </button>
      </div>

      <div aria-live="polite">
        {loading && <p className="ai-scrape-hint">Reading the website. This can take up to a minute or two...</p>}
        {!loading && error && <p className="form-error">{error}</p>}
        {!loading && !error && !result && options.length === 0 && (
          <p className="ai-scrape-hint">Nothing is saved until you submit the form.</p>
        )}
        {!loading && result && (
          <p className="ai-scrape-hint">
            Form filled in, not saved yet. AI can make mistakes, so check every field.
          </p>
        )}
      </div>

      {options.length > 0 && (
        <div className="ai-scrape-section">
          <strong>{options.length} results found. Choose one to fill in:</strong>
          <ul className="ai-scrape-options">
            {options.map((o) => (
              <li key={`${o.name}|${o.detail}`}>
                <button type="button" className="ai-scrape-option" disabled={loading} onClick={() => scrape(o)}>
                  {o.name}
                  {o.detail && <span>{o.detail}</span>}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!loading && result && (
        <>
          {changed.length > 0 && (
            <div className="ai-scrape-section">
              <strong>Changed fields. Compare with the previous value:</strong>
              {changed.map((k) => {
                const restored = form[k] === result.before[k]
                return (
                  <div key={k} className="ai-scrape-change">
                    <div>
                      <span className="ai-scrape-field">{labels[k]}</span>
                      <div className="ai-scrape-old">Previous: {show(k, result.before[k])}</div>
                      <div>Website: {show(k, result.filled[k])}</div>
                    </div>
                    <button
                      type="button"
                      className="btn-cancel"
                      onClick={() => onFill({ [k]: restored ? result.filled[k] : result.before[k] })}
                    >
                      {restored ? 'Use website' : 'Keep previous'}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
          {missing.length > 0 && (
            <p className="ai-scrape-section">
              <strong>Not found, left unchanged:</strong> {missing.map((k) => labels[k]).join(', ')}
            </p>
          )}
          {result.notes.length > 0 && (
            <div className="ai-scrape-section">
              <strong>Please check:</strong>
              <ul className="ai-scrape-notes">
                {result.notes.map((n) => <li key={n}>{n}</li>)}
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  )
}
