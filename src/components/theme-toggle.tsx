import { useEffect, useLayoutEffect, useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from './ui/button'

const storageKey = 'examply.theme'
const systemQuery = '(prefers-color-scheme: dark)'
const schemeMeta = 'meta[name="color-scheme"]'

function colorScheme(value: unknown) {
  return value === 'light' || value === 'dark' ? value : null
}

export function ThemeToggle() {
  const [preference, setPreference] = useState(() =>
    colorScheme(document.querySelector<HTMLMetaElement>(schemeMeta)?.content),
  )
  const [systemDark, setSystemDark] = useState(() => matchMedia(systemQuery).matches)
  const dark = preference === 'dark' || (preference === null && systemDark)

  useEffect(() => {
    const media = matchMedia(systemQuery)
    const syncSystem = () => setSystemDark(media.matches)
    const syncStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) setPreference(colorScheme(event.newValue))
    }
    syncSystem()
    media.addEventListener('change', syncSystem)
    window.addEventListener('storage', syncStorage)
    return () => {
      media.removeEventListener('change', syncSystem)
      window.removeEventListener('storage', syncStorage)
    }
  }, [])

  useLayoutEffect(() => {
    document.querySelector(schemeMeta)?.setAttribute('content', preference ?? 'light dark')
  }, [preference])

  function toggleTheme() {
    const next = dark === systemDark ? (dark ? 'light' : 'dark') : null
    try {
      if (next === null) localStorage.removeItem(storageKey)
      else localStorage.setItem(storageKey, next)
    } catch {
      // The theme can still be applied in this tab.
    }
    setPreference(next)
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Tema oscuro"
      aria-pressed={dark}
      title={dark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
      onClick={toggleTheme}
    >
      {dark ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
    </Button>
  )
}
