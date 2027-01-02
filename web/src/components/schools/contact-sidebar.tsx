import { ExternalLink, Globe, Mail, Phone, Share2 } from "lucide-react"
import { useLanguage } from "@/lib/i18n/language-context"

interface ContactSidebarProps {
  website: string | null
  email?: string | null
  phone?: string | null
  socials?: { label: string; url: string | null }[]
}

const LINK_CLASS =
  "inline-flex min-h-6 items-center gap-1.5 break-words font-semibold text-green-deep underline-offset-4 hover:underline [overflow-wrap:anywhere]"

const toHref = (url: string) => (/^https?:\/\//i.test(url) ? url : `https://${url}`)

export function ContactSidebar({ website, email, phone, socials = [] }: ContactSidebarProps) {
  const { t } = useLanguage()
  const socialLinks = socials.filter((s): s is { label: string; url: string } => !!s.url)
  if (!website && !email && !phone && socialLinks.length === 0) return null

  return (
    <aside className="surface-white rounded-2xl border border-cream-line p-6 md:p-7">
      <h2 className="font-display text-card font-bold">{t("schoolDetail.contactDetails")}</h2>
      <dl className="mt-5 flex flex-col gap-5">
        {website && (
          <ContactRow icon={<Globe size={18} />} label={t("schoolDetail.website")}>
            <a href={toHref(website)} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
              {website.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")}
              <ExternalLink size={14} className="flex-shrink-0" aria-hidden="true" />
            </a>
          </ContactRow>
        )}
        {email && (
          <ContactRow icon={<Mail size={18} />} label={t("schoolDetail.email")}>
            <a href={`mailto:${email}`} className={LINK_CLASS}>
              {email}
            </a>
          </ContactRow>
        )}
        {phone && (
          <ContactRow icon={<Phone size={18} />} label={t("schoolDetail.phone")}>
            <a href={`tel:${phone.replace(/[^+\d]/g, "")}`} className={LINK_CLASS}>
              {phone}
            </a>
          </ContactRow>
        )}
        {socialLinks.length > 0 && (
          <ContactRow icon={<Share2 size={18} />} label={t("schoolDetail.socialMedia")}>
            <span className="flex flex-wrap gap-x-4 gap-y-1">
              {socialLinks.map((s) => (
                <a key={s.label} href={toHref(s.url)} target="_blank" rel="noopener noreferrer" className={LINK_CLASS}>
                  {s.label}
                </a>
              ))}
            </span>
          </ContactRow>
        )}
      </dl>
    </aside>
  )
}

function ContactRow({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-3.5">
      <span aria-hidden="true" className="mt-0.5 text-green">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-sm text-ink-muted">{label}</dt>
        <dd>{children}</dd>
      </div>
    </div>
  )
}
