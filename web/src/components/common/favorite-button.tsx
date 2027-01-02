import { useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useNavigate, useRouterState } from "@tanstack/react-router"
import { Heart } from "lucide-react"
import { showToast } from "@/components/common/toast"
import { type FavoriteType, useFavoriteIds } from "@/hooks/use-favorite-ids"
import { useLanguage } from "@/lib/i18n/language-context"

// "overlay" sits on a photo, "inline" sits next to other buttons.
type FavoriteButtonVariant = "overlay" | "inline"

interface FavoriteButtonProps {
  type: FavoriteType
  itemId: string
  onToggle?: (favorited: boolean) => void
  variant?: FavoriteButtonVariant
  className?: string
}

const ENDPOINT: Record<FavoriteType, string> = {
  school: "/api/favorites/schools",
  program: "/api/favorites/programs",
  openhouse: "/api/favorites/openhouses",
}

const BODY_KEY: Record<FavoriteType, string> = {
  school: "schoolId",
  program: "programId",
  openhouse: "openHouseId",
}

export function FavoriteButton({
  type,
  itemId,
  onToggle,
  variant = "overlay",
  className = "",
}: FavoriteButtonProps) {
  const { isFavorited, setFavorited } = useFavoriteIds()
  const favorited = isFavorited(type, itemId)
  const [pending, setPending] = useState(false)
  const { t } = useLanguage()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const href = useRouterState({ select: (s) => s.location.href })

  async function handleClick() {
    if (pending) return
    setPending(true)
    const next = !favorited
    setFavorited(type, itemId, next)

    try {
      const res = next
        ? await fetch(ENDPOINT[type], {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ [BODY_KEY[type]]: itemId }),
          })
        : await fetch(`${ENDPOINT[type]}/${itemId}`, { method: "DELETE" })

      if (res.status === 401) {
        setFavorited(type, itemId, favorited)
        navigate({ to: "/login", search: { redirect: href } })
        return
      }
      if (!res.ok) throw new Error("Failed to update favorite")

      if (next) {
        fetch("/api/track/pageview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "favorite" }),
        }).catch(() => {})
      }
      queryClient.invalidateQueries({ queryKey: ["favorites", "me"] })
      showToast({
        message: t(next ? "favorites.added" : "favorites.removed"),
        linkTo: next ? "/favorites" : undefined,
        linkLabel: t("favorites.viewAll"),
      })
      onToggle?.(next)
    } catch {
      setFavorited(type, itemId, favorited)
      showToast({ message: t("favorites.updateFailed") })
    } finally {
      setPending(false)
    }
  }

  const look =
    variant === "overlay"
      ? "bg-white shadow-rest hover:shadow-lift"
      : "border border-cream-line bg-white hover:border-green/40"

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={favorited}
      aria-label={favorited ? t("favorites.removeFromFavorites") : t("favorites.addToFavorites")}
      disabled={pending}
      className={`flex h-11 w-11 flex-shrink-0 cursor-pointer items-center justify-center rounded-full transition-[box-shadow,border-color] duration-150 ${look} ${className}`}
    >
      <Heart
        size={19}
        className={`transition-[color,transform] duration-250 ${favorited ? "scale-110 text-danger" : "text-ink-muted"}`}
        fill={favorited ? "currentColor" : "none"}
        aria-hidden="true"
      />
    </button>
  )
}
