import { useEffect, useState } from 'react'

/** Pilihan terakhir Aplikasi/Project, dipakai bersama oleh semua halaman. */
export const LAST_APP_KEY = 'nigmasim.lastAppId'
export const LAST_PROJECT_KEY = 'nigmasim.lastProjectId'
export const lastScreenKey = (projectId: number) => `nigmasim.lastScreenId.${projectId}`

export function readId(key: string): number | null {
  return Number(localStorage.getItem(key)) || null
}

export function writeId(key: string, id: number | null): void {
  if (id) localStorage.setItem(key, String(id))
  else localStorage.removeItem(key)
}

/** useState<number | null> yang nilainya diingat di localStorage. */
export function usePersistedId(key: string) {
  const [id, setId] = useState<number | null>(() => readId(key))
  useEffect(() => writeId(key, id), [key, id])
  return [id, setId] as const
}

/** Pertahankan `current` bila masih ada di daftar; kalau tidak, pakai fallback / item pertama. */
export function keepOr<T extends { id: number }>(
  items: T[],
  current: number | null,
  fallback?: T,
): number | null {
  if (current && items.some((i) => i.id === current)) return current
  return (fallback ?? items[0])?.id ?? null
}
