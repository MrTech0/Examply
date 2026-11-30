import { progressMetadataSchema, progressSchema, type Progress } from './types'

export const STORAGE_KEY = 'examply.progress'

export function emptyProgress(): Progress {
  return { version: 1, active: null, completed: {} }
}

export function parseProgress(raw: string | null) {
  if (raw === null) return { progress: emptyProgress(), recovered: false }
  try {
    const data: unknown = JSON.parse(raw)
    const parsed = progressSchema.safeParse(data)
    if (parsed.success) return { progress: parsed.data, recovered: false }
    const metadata = progressMetadataSchema.safeParse(data)
    if (metadata.success) return { progress: { ...metadata.data, active: null }, recovered: true }
  } catch {
    // Malformed JSON follows the same recovery as an incompatible schema.
  }
  return { progress: emptyProgress(), recovered: true }
}

export function readProgress() {
  try {
    return { ...parseProgress(window.localStorage.getItem(STORAGE_KEY)), canSave: true }
  } catch {
    return { progress: emptyProgress(), recovered: false, canSave: false }
  }
}

export function writeProgress(storage: Pick<Storage, 'setItem'>, progress: Progress) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(progress))
    return true
  } catch {
    return false
  }
}
