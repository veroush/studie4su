import { useNavigate } from "@tanstack/react-router"
import { useCallback } from "react"

const STORAGE_KEY = "program_compare"
const MAX_ITEMS = 3

function readIds(): string[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]")
  } catch {
    return []
  }
}

function writeIds(ids: string[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
}

export function useProgramCompare() {
  const navigate = useNavigate()
  const addProgram = useCallback((programId: string) => {
    const ids = readIds()

    if (ids.includes(programId)) {
      navigate({ to: "/program-compare", search: { ids: ids.join(",") } })
      return
    }

    if (ids.length >= MAX_ITEMS) {
      navigate({ to: "/program-compare", search: { ids: ids.join(","), replace: programId } })
      return
    }

    const next = [...ids, programId]
    writeIds(next)
    navigate({ to: "/program-compare", search: { ids: next.join(",") } })
  }, [navigate])

  return { addProgram }
}
