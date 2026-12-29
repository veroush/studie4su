import { BookOpen, GitCompareArrows, GraduationCap, MapPin } from "lucide-react"
import { Breadcrumb } from "@/components/common/breadcrumb"
import { Button } from "@/components/common/button"
import { FavoriteButton } from "@/components/common/favorite-button"
import { SchoolImage } from "@/components/common/school-image"
import { useLanguage } from "@/lib/i18n/language-context"
import { schoolTypeLabel } from "@/lib/school"

interface SchoolHeroProps {
  school: {
    id: string
    name: string
    shortName: string | null
    type: string
    location: string | null
    imageUrl: string | null
    programCount: number
  }
  onCompareClick?: () => void
}

export function SchoolHero({ school, onCompareClick }: SchoolHeroProps) {
  const { t } = useLanguage()
  const shortName = school.shortName ?? school.name
  return (
    <header className="surface-dark overflow-hidden">
      <div className="container-page grid items-center gap-8 pb-12 pt-9 md:gap-10 md:pb-16 md:pt-12 lg:grid-cols-[1fr_27rem]">
        <div className="min-w-0">
          <Breadcrumb
            className="mb-4"
            items={[
              { label: t("common.home"), to: "/" },
              { label: t("schoolDetail.breadcrumb"), to: "/schools" },
              { label: shortName },
            ]}
          />
          <h1 className="font-display text-title font-bold text-cream">{school.name}</h1>
          <ul className="mt-5 flex flex-wrap gap-x-6 gap-y-2.5 text-[#b9cdc0]">
            <li className="flex items-center gap-2">
              <GraduationCap size={18} className="flex-shrink-0 text-gold" aria-hidden="true" />
              {schoolTypeLabel(school.type, t)}
            </li>
            <li className="flex items-center gap-2">
              <BookOpen size={18} className="flex-shrink-0 text-gold" aria-hidden="true" />
              {school.programCount} {t(school.programCount === 1 ? "schools.programsCountSuffixOne" : "schools.programsCountSuffixMany")}
            </li>
            <li className="flex items-center gap-2">
              <MapPin size={18} className="flex-shrink-0 text-gold" aria-hidden="true" />
              {school.location || t("schoolDetail.suriname")}
            </li>
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {school.programCount > 0 && (
              <Button variant="gold" onClick={onCompareClick}>
                <GitCompareArrows size={18} aria-hidden="true" />
                {t("schoolDetail.compareProgram")}
              </Button>
            )}
            <FavoriteButton type="school" itemId={school.id} variant="inline" />
          </div>
        </div>

        <SchoolImage
          src={school.imageUrl}
          name={shortName}
          priority
          className="aspect-[16/10] w-full max-w-[27rem] rounded-2xl border border-white/15 shadow-overlay max-lg:order-first max-lg:hidden max-lg:max-w-none sm:max-lg:block sm:max-lg:aspect-[21/9]"
        />
      </div>
    </header>
  )
}
