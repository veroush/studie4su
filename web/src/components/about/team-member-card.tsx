import { useLanguage } from '@/lib/i18n/language-context'

interface TeamMemberCardProps {
  member: {
    name: string
    role: string
    roleEn?: string
    bio: string
    bioEn?: string
    image: string
  }
}

export function TeamMemberCard({ member }: TeamMemberCardProps) {
  const { lang } = useLanguage()
  const role = (lang === 'en' && member.roleEn) || member.role
  const bio = (lang === 'en' && member.bioEn) || member.bio
  const alt = lang === 'en' ? `Illustration of ${member.name}` : `Illustratie van ${member.name}`

  return (
    <article className="rounded-2xl border border-cream-line bg-white p-6 md:p-8">
      <div className="flex items-center gap-5 md:gap-7">
        <img
          src={`/img/${member.image}`}
          alt={alt}
          loading="lazy"
          className="h-28 w-28 flex-shrink-0 rounded-xl bg-cream object-contain p-2 sm:h-40 sm:w-40 sm:p-3"
        />
        <div className="min-w-0">
          <h3 className="font-display text-2xl font-bold leading-tight md:text-[1.75rem]">{member.name}</h3>
          <p className="mt-2 text-sm font-semibold leading-relaxed text-gold-ink md:text-base">{role}</p>
        </div>
      </div>
      <p className="mt-6 leading-relaxed text-ink-muted">{bio}</p>
    </article>
  )
}
