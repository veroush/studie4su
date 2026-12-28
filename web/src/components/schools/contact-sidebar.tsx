import { Globe, ExternalLink, Mail, Phone } from "lucide-react"
import { useLanguage } from "@/lib/i18n/language-context"

interface ContactSidebarProps {
  website: string | null
  email?: string | null
  phone?: string | null
  socials?: { label: string; url: string | null }[]
}

const LINK_CLASS = "inline-flex items-center gap-1.5 text-[#15803d] hover:text-[#166534] text-sm transition-colors"

const toHref = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`)

export function ContactSidebar({ website, email, phone, socials = [] }: ContactSidebarProps) {
  const { t } = useLanguage()
  const socialLinks = socials.filter((s): s is { label: string; url: string } => !!s.url)
  if (!website && !email && !phone && socialLinks.length === 0) return null

  return (
    <div className="bg-white rounded-2xl shadow-md p-6">
      <h3 className="font-display text-[1.15rem] font-semibold text-[#111827] mb-4 flex items-center gap-2">
        <Globe size={20} className="text-[#15803d]" />
        {t('schoolDetail.contactDetails')}
      </h3>
      <div className="flex flex-col gap-4">
        {website && (
          <div>
            <div className="text-xs text-[#6b7280] mb-1">{t('schoolDetail.website')}</div>
            <a href={toHref(website)} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
              <Globe size={16} />
              {website}
              <ExternalLink size={12} />
            </a>
          </div>
        )}
        {email && (
          <div>
            <div className="text-xs text-[#6b7280] mb-1">{t('schoolDetail.email')}</div>
            <a href={`mailto:${email}`} className={LINK_CLASS}>
              <Mail size={16} />
              {email}
            </a>
          </div>
        )}
        {phone && (
          <div>
            <div className="text-xs text-[#6b7280] mb-1">{t('schoolDetail.phone')}</div>
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className={LINK_CLASS}>
              <Phone size={16} />
              {phone}
            </a>
          </div>
        )}
        {socialLinks.length > 0 && (
          <div>
            <div className="text-xs text-[#6b7280] mb-1">{t('schoolDetail.socialMedia')}</div>
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {socialLinks.map((s) => (
                <a key={s.label} href={toHref(s.url)} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                  {s.label}
                  <ExternalLink size={12} />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}