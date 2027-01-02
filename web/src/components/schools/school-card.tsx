import { Link } from "@tanstack/react-router"
import { BookOpen, GitCompareArrows, MapPin } from "lucide-react"
import { FavoriteButton } from "@/components/common/favorite-button"
import { SchoolImage } from "@/components/common/school-image"
import { useLanguage } from "@/lib/i18n/language-context"
import { schoolTypeLabel } from "@/lib/school"

interface SchoolCardProps {
  school: {
    id: string
    name: string
    shortName?: string | null
    type: string
    location?: string | null
    imageUrl?: string | null
    programCount?: number
  }
  description?: string
}

// The title's link covers the whole card; the heart and Compare sit above it.
export function SchoolCard({ school, description }: SchoolCardProps) {
  const { t } = useLanguage()
  const programCount = school.programCount ?? 0

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-cream-line bg-white text-ink transition-[border-color,box-shadow,translate] duration-250 hover:-translate-y-1 hover:border-green/40 hover:shadow-lift">
      <div className="relative">
        <SchoolImage src={school.imageUrl} name={school.shortName ?? school.name} className="h-48" zoom />
        <span className="absolute bottom-3 left-3 rounded-full bg-green-tint px-3 py-1 text-xs font-semibold text-green-deep">
          {schoolTypeLabel(school.type, t)}
        </span>
        <FavoriteButton type="school" itemId={school.id} className="absolute right-3 top-3 z-10" />
      </div>

      <div className="flex flex-1 flex-col p-6">
        <h3 className="font-display text-card font-bold">
          <Link
            to="/schools/$schoolId"
            params={{ schoolId: school.id }}
            className="after:absolute after:inset-0 after:rounded-2xl"
          >
            {school.name}
          </Link>
        </h3>

        <p className="mt-2.5 flex items-start gap-2 text-sm text-ink-muted">
          <MapPin size={16} className="mt-0.5 flex-shrink-0 text-green" aria-hidden="true" />
          {school.location || t("schools.defaultLocation")}
        </p>

        {description && (
          <p className="mt-3 line-clamp-2 text-wrap text-sm leading-relaxed text-ink-muted">{description}</p>
        )}

        <div className="mt-auto flex items-center justify-between gap-3 pt-5 text-sm font-semibold">
          <span className="flex items-center gap-2">
            <BookOpen size={16} className="flex-shrink-0 text-green" aria-hidden="true" />
            {programCount} {t(programCount === 1 ? "schools.programsCountSuffixOne" : "schools.programsCountSuffixMany")}
          </span>
          <Link
            to="/schools/$schoolId"
            params={{ schoolId: school.id }}
            search={{ compare: "1" }}
            className="relative z-10 -my-2 inline-flex min-h-11 items-center gap-1.5 text-green-deep underline-offset-4 hover:underline"
          >
            <GitCompareArrows size={16} aria-hidden="true" />
            {t("schools.compareShort")}
          </Link>
        </div>
      </div>
    </article>
  )
}
