import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { Bell, Heart, Settings, LogOut } from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { AVATARS } from '@/lib/avatars'
import { useLanguage } from '@/lib/i18n/language-context'

interface ProfileDropdownProps {
  user: {
    name: string
    email: string
    avatar?: string | null
    image?: string | null
    platformAlerts?: boolean
  }
}

export function ProfileDropdown({ user }: ProfileDropdownProps) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [alertsEnabled, setAlertsEnabled] = useState(user.platformAlerts ?? true)
  const navigate = useNavigate()
  const wrapRef = useRef<HTMLDivElement>(null)

  const avatarObj = AVATARS.find((a) => a.id === user.avatar) ?? AVATARS[0]
  const AvatarIcon = avatarObj.icon

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('click', handleClickOutside)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('click', handleClickOutside)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [])

  async function handleLogout() {
    await authClient.signOut()
    navigate({ to: '/login' })
  }

  async function handleAlertsToggle(checked: boolean) {
    setAlertsEnabled(checked)
    await authClient.updateUser({ platformAlerts: checked })
  }

  return (
    <div className="relative" ref={wrapRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`${t('nav.profileMenu')}: ${user.name}`}
        aria-expanded={open}
        className="flex h-11 items-center gap-2 rounded-full border border-white/15 bg-white/[0.08] p-1 text-sm font-medium text-white transition-colors duration-150 hover:border-gold/50 hover:bg-white/[0.12] sm:pr-3.5"
      >
        <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-gold bg-gold/20 text-gold">
          {user.image ? (
            <img src={user.image} alt="" className="h-full w-full object-cover" />
          ) : (
            <AvatarIcon size={15} />
          )}
        </span>
        <span className="hidden max-w-[9rem] truncate sm:block">{user.name}</span>
      </button>

      {open && (
        <div
          className="absolute right-0 top-[calc(100%+10px)] z-[9999] w-[280px] overflow-hidden rounded-2xl border border-white/10 bg-forest-raised text-left shadow-overlay"
        >
          <div className="flex flex-col items-center bg-white/[0.03] px-5 pb-5 pt-6 text-center">
            <div className="mb-2.5 flex h-[60px] w-[60px] items-center justify-center overflow-hidden rounded-full border-2 border-gold bg-gold/15 text-gold">
              {user.image ? (
                <img src={user.image} alt="" className="h-full w-full object-cover" />
              ) : (
                <AvatarIcon size={28} />
              )}
            </div>
            <div className="mb-0.5 max-w-full truncate font-display text-lg font-bold text-white">{user.name}</div>
            <div className="break-all text-xs text-sage">{user.email}</div>
          </div>

          <hr className="border-t border-white/[0.07]" />

          <div className="p-2">
            <div className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5">
              <Bell size={16} className="w-5 flex-shrink-0 text-white/70" />
              <span className="flex-1 text-sm text-white/85">{t('profileMenu.notifications')}</span>
              <label className="relative inline-block h-6 w-11 flex-shrink-0">
                <input
                  type="checkbox"
                  aria-label={t('profileMenu.notifications')}
                  checked={alertsEnabled}
                  onChange={(e) => handleAlertsToggle(e.target.checked)}
                  className="peer h-0 w-0 opacity-0"
                />
                <span className="absolute inset-0 rounded-full bg-white/15 transition-colors before:absolute before:left-[3px] before:top-[3px] before:h-[18px] before:w-[18px] before:rounded-full before:bg-white before:shadow-[0_1px_4px_rgba(0,0,0,0.3)] before:transition-transform peer-checked:bg-gold peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-gold peer-checked:before:translate-x-5" />
              </label>
            </div>

            <Link
              to="/favorites"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-white/85 no-underline transition-colors hover:bg-white/[0.06]"
            >
              <Heart size={16} className="w-5 flex-shrink-0 text-white/70" />
              <span className="flex-1">{t('profileMenu.favorites')}</span>
              <span className="text-[1.1rem] text-sage">›</span>
            </Link>
            
            <Link
              to="/settings"
              onClick={() => setOpen(false)}
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm text-white/85 no-underline transition-colors hover:bg-white/[0.06]"
            >
              <Settings size={16} className="w-5 flex-shrink-0 text-white/70" />
              <span className="flex-1">{t('profileMenu.settings')}</span>
              <span className="text-[1.1rem] text-sage">›</span>
            </Link>
          </div>

          <hr className="border-t border-white/[0.07]" />

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-2 px-5 py-3.5 text-sm font-medium text-danger-soft transition-colors hover:bg-[rgba(220,38,38,0.08)]"
          >
            <LogOut size={16} /> <span>{t('profileMenu.logout')}</span>
          </button>
        </div>
      )}
    </div>
  )
}