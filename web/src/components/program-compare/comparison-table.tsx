import { X } from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useLanguage } from '@/lib/i18n/language-context'
import type { CompareProgram } from './types'

interface ComparisonTableProps {
  programs: CompareProgram[]
  onRemove: (id: string) => void
  /** Set while a fourth program waits for a place: "remove" then means "replace". */
  replacing?: boolean
}

const ROWS: { key: keyof CompareProgram; label: string }[] = [
  { key: 'duration', label: 'compare.duration' },
  { key: 'levelRequired', label: 'compare.level' },
  { key: 'tuitionCost', label: 'compare.tuition' },
  { key: 'careers', label: 'compare.careers' },
]

function DiffersLabel() {
  const { t } = useLanguage()
  return (
    <span className="rounded-full bg-gold px-2 py-0.5 text-xs font-semibold text-forest">{t('compare.differs')}</span>
  )
}

function CellValue({ program, field }: { program: CompareProgram; field: keyof CompareProgram }) {
  const { t } = useLanguage()
  const value = program[field]
  if (field === 'tuitionCost') return <>{!value || value === '0' ? t('compare.free') : value}</>
  if (!value) return <span className="text-ink-muted">—</span>
  if (field === 'careers') {
    const items = value.split(/[,;|]/).map((s) => s.trim()).filter(Boolean)
    return (
      <ul className="flex flex-col gap-1.5">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    )
  }
  return <>{value}</>
}

// One table for every screen. On phones each property gets its own full-width
// heading row, so the programs stay side by side and can really be compared.
export function ComparisonTable({ programs, onRemove, replacing = false }: ComparisonTableProps) {
  const { t, lang } = useLanguage()
  return (
    <table lang={lang === 'en' ? undefined : 'nl'} className="w-full table-fixed border-separate border-spacing-0 rounded-2xl border border-cream-line bg-white text-ink">
      <thead>
        <tr>
          <th scope="col" className="sticky top-[69px] z-10 w-44 rounded-tl-[15px] bg-forest max-md:hidden">
            <span className="sr-only">{t('compare.property')}</span>
          </th>
          {programs.map((program) => (
            <th
              scope="col"
              key={program.id}
              className="sticky top-[69px] z-10 border-l border-white/10 bg-forest px-2 py-3 text-left align-top font-normal text-cream [--focus:var(--color-gold)] first:border-l-0 last:rounded-tr-[15px] max-md:nth-2:rounded-tl-[15px] max-md:nth-2:border-l-0 md:p-6"
            >
              <div className="flex h-full flex-col gap-1">
                <Link
                  to="/programs/$programId"
                  params={{ programId: program.id }}
                  className="line-clamp-4 hyphens-auto font-display text-sm font-bold leading-snug underline-offset-4 [overflow-wrap:anywhere] hover:underline md:text-card"
                >
                  {program.name}
                </Link>
                <span className="text-xs text-sage md:text-sm">{program.school}</span>
                <button
                  type="button"
                  onClick={() => onRemove(program.id)}
                  aria-label={`${t(replacing ? 'compare.replaceShort' : 'compare.removeShort')}: ${program.name}`}
                  className={`mt-1.5 inline-flex min-h-8 w-fit items-center gap-1 rounded-md text-xs font-semibold transition-colors duration-150 pointer-coarse:min-h-11 md:text-sm ${
                    replacing ? 'bg-gold px-3 text-forest hover:bg-gold-light' : 'text-gold hover:text-gold-light'
                  }`}
                >
                  {!replacing && <X size={15} aria-hidden="true" />}
                  {t(replacing ? 'compare.replaceShort' : 'compare.removeShort')}
                </button>
              </div>
            </th>
          ))}
        </tr>
      </thead>
      {ROWS.map((row) => {
        const differs = programs.some((p) => (p[row.key] ?? '') !== (programs[0][row.key] ?? ''))
        return (
          <tbody key={row.key}>
            <tr className="md:hidden">
              <th scope="colgroup" colSpan={programs.length} className="border-t border-cream-line bg-green-tint px-2 py-2 text-left">
                <span className="flex items-center justify-between gap-2 text-sm font-semibold text-green-deep">
                  {t(row.label)}
                  {differs && <DiffersLabel />}
                </span>
              </th>
            </tr>
            <tr>
              <th scope="row" className="border-t border-cream-line p-6 text-left align-top font-semibold text-green-deep max-md:hidden">
                <span className="flex flex-col items-start gap-2">
                  {t(row.label)}
                  {differs && <DiffersLabel />}
                </span>
              </th>
              {programs.map((program) => (
                <td
                  key={program.id}
                  className={`hyphens-auto border-l border-t border-cream-line px-2 py-3 align-top text-[0.8125rem] leading-normal [overflow-wrap:anywhere] max-md:border-t-0 max-md:nth-2:border-l-0 md:p-6 md:text-base md:leading-relaxed ${
                    differs ? 'md:bg-gold-tint/50' : ''
                  }`}
                >
                  <CellValue program={program} field={row.key} />
                </td>
              ))}
            </tr>
          </tbody>
        )
      })}
    </table>
  )
}
