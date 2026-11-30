import { expect, it } from 'vitest'
import { emptyProgress, parseProgress, STORAGE_KEY, writeProgress } from './storage'

it('distingue un navegador nuevo de un formato dañado', () => {
  expect(parseProgress(null)).toEqual({ progress: emptyProgress(), recovered: false })
  expect(parseProgress('{')).toEqual({ progress: emptyProgress(), recovered: true })
  expect(parseProgress('{"version":2,"active":null,"completed":{}}').recovered).toBe(true)
})

it('guarda solo el intento activo y los identificadores completados', () => {
  const written = new Map<string, string>()
  const progress = { ...emptyProgress(), completed: { 'az-900': [1, 2] } }
  expect(
    writeProgress(
      {
        setItem: (key, value) => {
          written.set(key, value)
        },
      },
      progress,
    ),
  ).toBe(true)
  expect(parseProgress(written.get(STORAGE_KEY) ?? null).progress).toEqual(progress)
  expect(
    writeProgress(
      {
        setItem() {
          throw new Error('Límite de almacenamiento')
        },
      },
      progress,
    ),
  ).toBe(false)
})

it('conserva simulacros completados al recuperar un intento activo inválido', () => {
  const raw = JSON.stringify({
    version: 1,
    active: { id: 'corrupt' },
    completed: { 'az-900': [1, 3] },
  })
  expect(parseProgress(raw)).toEqual({
    progress: { version: 1, active: null, completed: { 'az-900': [1, 3] } },
    recovered: true,
  })
})
