import { useState } from 'react'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { User, Bell, Lock } from 'lucide-react'
import { getSession } from '@/lib/get-session'
import { authClient } from '@/lib/auth-client'
import { AVATARS } from '@/lib/avatars'
import { AvatarPicker } from '@/components/settings/avatar-picker'
import { SettingsSection, Card, CardBlock, CardDivider } from '@/components/settings/settings-card'
import { SettingsSidenav } from '@/components/settings/settings-sidenav'
import { LanguageToggle } from '@/components/settings/language-toggle'
import { ToggleList } from '@/components/settings/toggle-switch'
import { PasswordChangeForm } from '@/components/settings/password-change-form'
import { DangerZoneCard } from '@/components/settings/danger-zone-card'
import { Breadcrumb } from '@/components/common/breadcrumb'
import { Button } from '@/components/common/button'
import { TextField } from '@/components/common/text-field'
import { showToast as notify } from '@/components/common/toast'
import { PageShell } from '@/components/layout/page-shell'
import { usePageTitle } from '@/hooks/use-page-title'
import { useLanguage } from '@/lib/i18n/language-context'
import { pageHead } from '@/lib/page-head'

export const Route = createFileRoute('/settings')({
  beforeLoad: async () => {
    const session = await getSession()
    if (!session?.user) {
      throw redirect({ to: '/login', search: { redirect: '/settings' } })
    }
    return { user: session.user }
  },
  head: () => pageHead('Instellingen'),
  component: Settings,
})

function Settings() {
  const { user } = Route.useRouteContext()
  const { t } = useLanguage()
  usePageTitle(t('settingsPage.title'))

  const SECTIONS = [
    { id: 'profile', label: t('settingsPage.sectionProfile'), icon: User },
    { id: 'notifications', label: t('settingsPage.sectionNotifications'), icon: Bell },
    { id: 'account', label: t('settingsPage.sectionAccount'), icon: Lock },
  ]

  const [avatar, setAvatar] = useState(user.avatar ?? 'graduate')
  const [image, setImage] = useState<string | null>(user.image ?? null)
  const [name, setName] = useState(user.name ?? '')
  const [notifs, setNotifs] = useState({
    emailAnnouncements: user.emailAnnouncements ?? false,
    emailResources: user.emailResources ?? false,
    emailImportant: user.emailImportant ?? true,
    platformUpdates: user.platformUpdates ?? false,
    platformAlerts: user.platformAlerts ?? true,
  })
  const [pwPending, setPwPending] = useState(false)
  const [pwFeedback, setPwFeedback] = useState<{ text: string; ok: boolean } | null>(null)

  function showToast(message: string) {
    notify({ message })
  }

  async function handleAvatarSelect(id: string) {
    setAvatar(id)
    setImage(null)
    await authClient.updateUser({ avatar: id, image: null })
    showToast(t('settingsPage.photoSaved'))
  }

  async function handleImageUpload(dataUrl: string) {
    setImage(dataUrl)
    await authClient.updateUser({ image: dataUrl })
    showToast(t('settingsPage.photoSaved'))
  }

  async function handleImageRemove() {
    setImage(null)
    await authClient.updateUser({ image: null })
    showToast(t('settingsPage.photoRemoved'))
  }

  async function handleNameSave() {
    if (!name.trim()) return
    await authClient.updateUser({ name: name.trim() })
    showToast(t('settingsPage.nameSaved'))
  }

  async function handleNotifChange(id: string, checked: boolean) {
    setNotifs((prev) => ({ ...prev, [id]: checked }))
    await authClient.updateUser({ [id]: checked })
    showToast(checked ? t('settingsPage.notificationEnabled') : t('settingsPage.notificationDisabled'))
  }

  async function handlePasswordSubmit(data: { currentPassword: string; newPassword: string }) {
    setPwPending(true)
    setPwFeedback(null)
    const { error } = await authClient.changePassword({
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
    })
    setPwPending(false)
    if (error) {
      setPwFeedback({ text: error.message ?? t('settingsPage.passwordGenericError'), ok: false })
      return
    }
    setPwFeedback({ text: t('settingsPage.passwordUpdated'), ok: true })
  }

  return (
    <PageShell surface="dark">
      <div className="container-page py-9 md:py-12">
        <div className="mb-10">
          <Breadcrumb
            items={[{ label: t('common.home'), to: '/' }, { label: t('settingsPage.breadcrumb') }]}
            className="mb-4"
          />
          <h1 className="font-display text-title font-bold text-cream">{t('settingsPage.title')}</h1>
          <p className="mt-2 text-sage md:text-lg">{t('settingsPage.subtitle')}</p>
        </div>

        <div className="grid grid-cols-[220px_minmax(0,1fr)] gap-8 items-start max-md:grid-cols-[minmax(0,1fr)] lg:gap-12">
          <SettingsSidenav sections={SECTIONS} activeId="profile" />

          <div className="flex flex-col gap-12">
            <SettingsSection
              id="profile"
              title={t('settingsPage.sectionProfile')}
              description={t('settingsPage.profileDescription')}
            >
              <Card>
                <CardBlock>
                  <h3 className="font-semibold text-cream mb-1">
                    {t('settingsPage.photoLabel')}
                  </h3>
                  <p className="text-sm text-sage mb-0">
                    {t('settingsPage.photoDescription')}
                  </p>
                  <AvatarPicker
                    options={AVATARS}
                    selected={avatar}
                    onSelect={handleAvatarSelect}
                    image={image}
                    onImageUpload={handleImageUpload}
                    onImageRemove={handleImageRemove}
                  />
                </CardBlock>
                <CardDivider />
                <CardBlock>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      handleNameSave()
                    }}
                    className="flex items-end gap-2.5 max-sm:flex-col max-sm:items-stretch"
                  >
                    <TextField
                      variant="dark"
                      label={t('settingsPage.nameLabel')}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={t('settingsPage.namePlaceholder')}
                      autoComplete="name"
                      className="flex-1"
                    />
                    <Button type="submit" variant="gold" className="min-h-12!">
                      {t('settingsPage.save')}
                    </Button>
                  </form>
                </CardBlock>
                <CardDivider />
                <CardBlock>
                  <h3 className="font-semibold text-cream mb-1">
                    {t('settingsPage.languageLabel')}
                  </h3>
                  <p className="text-sm text-sage mb-4">
                    {t('settingsPage.languageDescription')}
                  </p>
                  <LanguageToggle />
                </CardBlock>
              </Card>
            </SettingsSection>

            <SettingsSection
              id="notifications"
              title={t('settingsPage.sectionNotifications')}
              description={t('settingsPage.notificationsDescription')}
            >
              <Card>
                <CardBlock>
                  <h3 className="font-semibold text-cream mb-3">
                    {t('settingsPage.emailNotificationsLabel')}
                  </h3>
                  <ToggleList
                    onChange={handleNotifChange}
                    items={[
                      {
                        id: 'emailAnnouncements',
                        label: t('settingsPage.announcements'),
                        description: t('settingsPage.announcementsDesc'),
                        checked: notifs.emailAnnouncements,
                      },
                      {
                        id: 'emailResources',
                        label: t('settingsPage.newMaterials'),
                        description: t('settingsPage.newMaterialsDesc'),
                        checked: notifs.emailResources,
                      },
                      {
                        id: 'emailImportant',
                        label: t('settingsPage.importantUpdates'),
                        description: t('settingsPage.importantUpdatesDesc'),
                        checked: notifs.emailImportant,
                      },
                    ]}
                  />
                </CardBlock>
                <CardDivider />
                <CardBlock>
                  <h3 className="font-semibold text-cream mb-3">
                    {t('settingsPage.platformNotificationsLabel')}
                  </h3>
                  <ToggleList
                    onChange={handleNotifChange}
                    items={[
                      {
                        id: 'platformUpdates',
                        label: t('settingsPage.updates'),
                        description: t('settingsPage.updatesDesc'),
                        checked: notifs.platformUpdates,
                      },
                      {
                        id: 'platformAlerts',
                        label: t('settingsPage.alerts'),
                        description: t('settingsPage.alertsDesc'),
                        checked: notifs.platformAlerts,
                      },
                    ]}
                  />
                </CardBlock>
              </Card>
            </SettingsSection>

            <SettingsSection
              id="account"
              title={t('settingsPage.sectionAccount')}
              description={t('settingsPage.accountDescription')}
            >
              <Card>
                <CardBlock>
                  <h3 className="font-semibold text-cream mb-1">
                    {t('settingsPage.changePasswordLabel')}
                  </h3>
                  <div className="mt-4">
                    <PasswordChangeForm onSubmit={handlePasswordSubmit} pending={pwPending} />
                  </div>
                  {pwFeedback && (
                    <p
                      role="status"
                      className={`mt-3 text-sm font-medium ${
                        pwFeedback.ok ? 'text-gold-light' : 'text-danger-soft'
                      }`}
                    >
                      {pwFeedback.text}
                    </p>
                  )}
                </CardBlock>
              </Card>

              <div className="h-4" />

              <DangerZoneCard />
            </SettingsSection>
          </div>
        </div>
      </div>
    </PageShell>
  )
}
