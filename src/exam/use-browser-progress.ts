import { useCallback, useEffect, useRef, useState } from 'react'
import { readProgress, STORAGE_KEY, writeProgress } from './storage'
import type { Progress } from './types'

type Notice = 'recovered' | 'unavailable' | null

export function useBrowserProgress() {
  const [initial] = useState(readProgress)
  const [progress, setProgress] = useState(initial.progress)
  const initiallyPersistent = initial.canSave && Boolean(navigator.locks)
  const [notice, setNotice] = useState<Notice>(
    !initiallyPersistent ? 'unavailable' : initial.recovered ? 'recovered' : null,
  )
  const [busy, setBusy] = useState(false)
  const current = useRef(initial.progress)
  const canPersist = useRef(initiallyPersistent)
  const dirty = useRef(false)
  const mounted = useRef(true)
  const changes = useRef<BroadcastChannel | null>(null)
  const releaseLock = useRef<(() => void) | null>(null)
  const pendingClaim = useRef<Promise<boolean> | null>(null)

  const update = useCallback((next: Progress) => {
    current.current = next
    setProgress(next)
  }, [])

  const refresh = useCallback(() => {
    if (!canPersist.current || dirty.current) return
    const next = readProgress()
    if (!next.canSave) {
      canPersist.current = false
      setNotice('unavailable')
      return
    }
    if (next.recovered) setNotice('recovered')
    update(next.progress)
  }, [update])

  const release = useCallback((force = false) => {
    if (!force && dirty.current) return
    releaseLock.current?.()
    releaseLock.current = null
  }, [])

  const updateAvailability = useCallback(() => {
    if (!canPersist.current || releaseLock.current) return
    void navigator.locks
      .query()
      .then(({ held }) => {
        if (mounted.current && !releaseLock.current)
          setBusy(Boolean(held?.some(({ name }) => name === STORAGE_KEY)))
      })
      .catch(() => {
        // Claiming the lock determines whether the browser permits persistent writes.
      })
  }, [])

  const claim = useCallback(async () => {
    if (releaseLock.current || !canPersist.current) return true
    if (pendingClaim.current) return pendingClaim.current

    const pending = new Promise<boolean>((resolve) => {
      void navigator.locks
        .request(STORAGE_KEY, { ifAvailable: true }, async (lock) => {
          if (!mounted.current) {
            resolve(false)
            return
          }
          setBusy(lock === null)
          if (!lock) {
            refresh()
            resolve(false)
            return
          }
          refresh()
          await new Promise<void>((releaseHold) => {
            releaseLock.current = releaseHold
            changes.current?.postMessage('claimed')
            resolve(true)
          })
        })
        .then(() => {
          changes.current?.postMessage('released')
        })
        .catch(() => {
          if (mounted.current) {
            canPersist.current = false
            setNotice('unavailable')
            setBusy(false)
          }
          resolve(mounted.current)
        })
    })
    pendingClaim.current = pending
    try {
      return await pending
    } finally {
      pendingClaim.current = null
    }
  }, [refresh])

  useEffect(() => {
    mounted.current = true
    const channel =
      typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel(STORAGE_KEY)
    changes.current = channel
    const observe = () => {
      if (!releaseLock.current) refresh()
      updateAvailability()
    }
    const onStorage = ({ key, newValue }: StorageEvent) => {
      if (key !== STORAGE_KEY && key !== null) return
      if (!releaseLock.current || newValue === null) refresh()
      updateAvailability()
    }
    const onPageHide = () => release(true)
    channel?.addEventListener('message', observe)
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', observe)
    window.addEventListener('pagehide', onPageHide)
    updateAvailability()
    return () => {
      mounted.current = false
      release(true)
      changes.current = null
      channel?.close()
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', observe)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [refresh, release, updateAvailability])

  const save = useCallback(
    (next: Progress) => {
      let saved = false
      if (canPersist.current && releaseLock.current) {
        try {
          saved = writeProgress(window.localStorage, next)
        } catch {
          // Keep the current attempt in memory and retry the next write.
        }
      }
      dirty.current = !saved
      setNotice(saved ? null : 'unavailable')
      update(next)
    },
    [update],
  )

  const getProgress = useCallback(() => current.current, [])

  return { progress, notice, busy, claim, release, save, getProgress }
}
