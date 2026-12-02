import { expect, test, type Page } from '@playwright/test'
import type { Attempt } from '../src/exam/types'

const az900Path = '/?estudio=cloud/microsoft/az-900'
const ccstPath = '/?estudio=redes/cisco/100-140'

test('el catálogo abre el AZ-900 y conserva la jerarquía al recargar o retroceder', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Elige un área de estudio' })).toBeVisible()
  await page.getByRole('link', { name: /^Cloud/ }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Cloud', exact: true })).toBeFocused()
  await page.getByRole('link', { name: /^Microsoft/ }).click()
  await page.getByRole('link', { name: /^AZ-900/ }).click()
  await expect(page).toHaveURL(az900Path)
  await page.reload()
  await expect(page.getByRole('button', { name: 'Empezar práctica' })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Ruta de estudio' }).getByRole('link', { name: 'AZ-900' })).toHaveAttribute('aria-current', 'page')
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Microsoft', exact: true })).toBeVisible()
  await page.goForward()
  await expect(page.getByRole('heading', { name: 'Prepárate para el AZ-900' })).toBeVisible()
})

test('las rutas inexistentes permiten volver al catálogo', async ({ page }) => {
  await page.goto('/?estudio=redes/microsoft/az-900')
  await expect(page.getByRole('heading', { name: 'Página no disponible' })).toBeVisible()
  await page.getByRole('link', { name: 'Volver al catálogo' }).click()
  await expect(page.getByRole('heading', { name: 'Elige un área de estudio' })).toBeVisible()
})

function readAttempt(page: Page) {
  return page.evaluate(
    () => JSON.parse(localStorage.getItem('examply.progress') ?? '{}').active as Attempt,
  )
}

async function answerCurrent(page: Page, correct: boolean) {
  const { questions, index } = await readAttempt(page)
  const question = questions[index]
  if (question.interaction) {
    const selected = correct ? question.correct : [...question.correct.slice(1), question.correct[0]]
    for (const [position, option] of selected.entries()) {
      await page.getByRole('combobox').nth(position).selectOption(String(option))
    }
    return
  }
  const selected = correct
    ? question.correct
    : [question.options.findIndex((_, index) => !question.correct.includes(index)), ...question.correct.slice(1)]
  const role = question.correct.length === 1 ? 'radio' : 'checkbox'

  for (const index of selected) {
    await page.getByRole(role, { name: question.options[index].text, exact: true }).check()
  }
}

test('avisa de las opciones que faltan y explica cada opción al corregir', async ({ page }) => {
  await page.goto(ccstPath)
  await page.getByRole('button', { name: 'Empezar práctica' }).click()
  await expect(page.getByText('Pregunta 1 de 50', { exact: true })).toBeVisible()
  const { questions } = await readAttempt(page)
  const index = questions.findIndex(({ interaction, correct }) => !interaction && correct.length > 1)
  const question = questions[index]
  await page.getByRole('button', { name: `Pregunta ${index + 1}, sin responder`, exact: true }).click()
  const check = page.getByRole('button', { name: 'Comprobar respuesta' })
  const counter = page.getByRole('status').filter({ hasText: /selecciona/i })
  await expect(counter).toBeVisible()
  for (let count = 0; count < question.correct.length - 1; count++) {
    await expect(check).toBeDisabled()
    await page.getByRole('checkbox').nth(question.correct[count]).check()
  }
  await expect(counter).toHaveText('Te falta seleccionar 1 opción.')
  await expect(check).toBeDisabled()
  const wrong = question.options.findIndex((_, option) => !question.correct.includes(option))
  await page.getByRole('checkbox').nth(wrong).check()
  await expect(counter).toHaveText(`${question.correct.length} de ${question.correct.length} seleccionadas`)
  await check.click()
  await expect(page.getByText('Respuesta incorrecta', { exact: true })).toBeVisible()
  for (const { rationale } of question.options) {
    await expect(page.getByText(rationale, { exact: true }).first()).toBeVisible()
  }
})

test('conserva un ejercicio parcial al recargar y corrige orden y emparejamiento al entregar', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 })
  await page.goto(ccstPath)
  await startSimulation(page)
  const { questions } = await readAttempt(page)
  const orderIndex = questions.findIndex(({ interaction }) => interaction?.type === 'order')
  const matchIndex = questions.findIndex(({ interaction }) => interaction?.type === 'match')
  const order = questions[orderIndex]
  const match = questions[matchIndex]
  await page.getByRole('button', { name: `Pregunta ${orderIndex + 1}, sin responder`, exact: true }).click()
  await page.getByLabel('Paso 2', { exact: true }).selectOption(String(order.correct[1]))
  await page.getByRole('button', { name: 'Marcar pendiente' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Retomar intento' }).click()
  await expect(page.getByLabel('Paso 1', { exact: true })).toHaveValue('-1')
  await expect(page.getByLabel('Paso 2', { exact: true })).toHaveValue(String(order.correct[1]))
  await expect(
    page.getByText(order.options[order.correct[1]].text, { exact: true }).filter({ visible: true }),
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Quitar marca de pendiente' })).toBeVisible()
  await answerCurrent(page, true)
  await page.getByRole('button', { name: `Pregunta ${matchIndex + 1}, sin responder`, exact: true }).click()
  await answerCurrent(page, false)
  await expect(page.getByText(match.options[match.correct[0]].rationale, { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Entregar simulacro' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Entregar ahora' }).click()
  await expect(page.getByText('1/50', { exact: true })).toBeVisible()
  await page.locator('summary').filter({ hasText: match.prompt }).click()
  for (const { rationale } of match.options) {
    await expect(page.getByText(rationale, { exact: true }).first()).toBeVisible()
  }
})

async function startSimulation(page: Page) {
  await page.getByRole('button', { name: 'Elegir simulacro' }).click()
  await page.getByRole('button', { name: 'Iniciar simulacro 1' }).click()
  await expect(page.getByText('Pregunta 1 de 50', { exact: true })).toBeVisible()
}

test('Cisco ofrece práctica independiente con corrección y referencias oficiales', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: /^Redes/ }).click()
  await page.getByRole('link', { name: /^Cisco/ }).click()
  await page.getByRole('link', { name: /^CCST IT Support/ }).click()
  await expect(page).toHaveURL(ccstPath)
  await expect(page.getByText('50 minutos', { exact: true })).toBeVisible()
  await expect(page.getByText('Preguntas por simulacro · reparto de Examply')).toBeVisible()
  await page.getByRole('button', { name: 'Empezar práctica' }).click()
  await expect(page.getByText('Pregunta 1 de 50', { exact: true })).toBeVisible()
  const practice = await page.evaluate(
    () => JSON.parse(localStorage.getItem('examply.progress') ?? '{}').active,
  )
  expect(practice.deadline).toBeNull()
  expect(practice.questions).toHaveLength(50)
  expect(practice.questions.map((question: { set: number | null }) => question.set)).toEqual(
    Array.from({ length: 50 }, () => null),
  )
  await answerCurrent(page, false)
  await page.getByRole('button', { name: 'Comprobar respuesta' }).click()
  await expect(page.getByText('Respuesta incorrecta', { exact: true })).toBeVisible()
  const source = practice.questions[0].sources[0]
  await expect(page.getByRole('link', { name: source.label + ' (abre una pestaña nueva)', exact: true }))
    .toHaveAttribute('href', source.url)
  await page.reload()
  await page.getByRole('button', { name: 'Retomar intento' }).click()
  await expect(page.getByText('Respuesta incorrecta', { exact: true })).toBeVisible()
})

test('el simulacro de Cisco dura 50 minutos, permite revisar y califica al vencer', async ({ page }) => {
  const started = Date.parse('2026-12-01T10:00:00Z')
  await page.clock.install({ time: new Date(started) })
  await page.goto(ccstPath)
  await startSimulation(page)
  const simulation = await page.evaluate(() => {
    const active = JSON.parse(localStorage.getItem('examply.progress') ?? '{}').active
    return { ...active, remaining: active.deadline - Date.now() }
  })
  expect(simulation.exam.id).toBe('100-140')
  expect(simulation.remaining).toBeGreaterThan(49 * 60_000)
  expect(simulation.remaining).toBeLessThanOrEqual(50 * 60_000)
  expect(simulation.questions.map((question: { set: number | null }) => question.set)).toEqual(
    Array.from({ length: 50 }, () => 1),
  )
  await page.getByRole('button', { name: 'Marcar pendiente' }).click()
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click()
  await page.getByRole('button', { name: /Pregunta 1, pendiente/ }).click()
  await expect(page.getByRole('button', { name: 'Quitar marca de pendiente' })).toBeVisible()
  await answerCurrent(page, true)
  await expect(page.getByText('Respuesta correcta', { exact: true })).toHaveCount(0)
  await page.clock.fastForward('50:01')
  await expect(page.getByRole('heading', { name: 'Resultado del simulacro' })).toBeVisible()
  await expect(page.getByText('Tiempo agotado', { exact: true })).toBeVisible()
  await expect(page.getByText('1/50', { exact: true })).toBeVisible()
  expect(
    await page.evaluate(() => JSON.parse(localStorage.getItem('examply.progress') ?? '{}').completed),
  ).toEqual({ '100-140': [1] })
  await page.goto(az900Path)
  await page.getByRole('button', { name: 'Elegir simulacro' }).click()
  await expect(page.getByRole('button', { name: 'Iniciar simulacro 1' })).toBeEnabled()
})

test('el tema oscuro sigue el sistema y recuerda una elección manual', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto(az900Path)
  const toggle = page.getByRole('button', { name: 'Tema oscuro' })
  const body = page.locator('body')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  const darkBackground = await body.evaluate((element) => getComputedStyle(element).backgroundColor)

  await page.emulateMedia({ colorScheme: 'light' })
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await expect(body).not.toHaveCSS('background-color', darkBackground)
  await toggle.click()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await expect(body).toHaveCSS('background-color', darkBackground)

  await page.reload()
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Empezar práctica' }).click()
  await expect(page.getByText('Pregunta 1 de 50', { exact: true })).toBeVisible()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
  await toggle.click()
  await expect(page.locator('html')).toHaveCSS('color-scheme', 'light dark')
  await expect(body).not.toHaveCSS('background-color', darkBackground)
})

test('práctica permite marcar, retroceder y consultar la corrección', async ({ page }) => {
  await page.goto(az900Path)
  await page.getByRole('button', { name: 'Empezar práctica' }).click()
  await page.getByRole('button', { name: 'Marcar pendiente' }).click()
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click()
  await page.getByRole('button', { name: /Pregunta 1, pendiente/ }).click()
  await expect(page.getByRole('button', { name: 'Quitar marca de pendiente' })).toBeVisible()
  await answerCurrent(page, false)
  await page.getByRole('button', { name: 'Comprobar respuesta' }).click()
  await expect(page.getByText('Respuesta incorrecta', { exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: /Microsoft Learn/ }).first()).toBeVisible()
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click()
  await answerCurrent(page, true)
  await page.getByRole('button', { name: 'Comprobar respuesta' }).click()
  await expect(page.getByText('Respuesta correcta', { exact: true })).toBeVisible()
  const explanation = page.getByText('Ver explicación', { exact: true })
  await expect(explanation).toBeVisible()
  await expect(page.getByRole('link', { name: /Microsoft Learn/ })).toHaveCount(0)
  await explanation.click()
  await expect(page.getByRole('link', { name: /Microsoft Learn/ }).first()).toBeVisible()
})

test('un simulacro se recupera tras recargar y corrige al vencer', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-29T12:00:00Z') })
  await page.goto(az900Path)
  await startSimulation(page)
  await answerCurrent(page, true)
  await page.getByRole('button', { name: 'Siguiente', exact: true }).click()
  await page.getByRole('button', { name: 'Marcar pendiente' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Retomar intento' }).click()
  await expect(page.getByRole('button', { name: 'Quitar marca de pendiente' })).toBeVisible()
  await expect(page.getByText('Respuesta correcta', { exact: true })).toHaveCount(0)
  await page.clock.fastForward('46:00')
  await expect(page.getByRole('heading', { name: 'Resultado del simulacro' })).toBeVisible()
  await expect(page.getByText('Tiempo agotado', { exact: true })).toBeVisible()
  await expect(page.getByText('1/50', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Prepárate para el AZ-900' })).toBeVisible()
  await page.getByRole('button', { name: 'Elegir simulacro' }).click()
  await expect(page.getByRole('button', { name: 'Iniciar simulacro 1' })).toHaveCount(0)
})

test('la entrega manual confirma las preguntas sin responder', async ({ page }) => {
  await page.goto(az900Path)
  await startSimulation(page)
  await page.getByRole('button', { name: 'Entregar simulacro' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('50 preguntas sin responder')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Entregar simulacro' })).toBeFocused()
  await page.keyboard.press('Enter')
  await dialog.getByRole('button', { name: 'Entregar ahora' }).click()
  await expect(page.getByRole('heading', { name: 'Resultado del simulacro' })).toBeVisible()
  await expect(page.getByText('0/50', { exact: true })).toBeVisible()
})

test('volver después del plazo corrige directamente las respuestas guardadas', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-29T12:00:00Z') })
  await page.goto(az900Path)
  await startSimulation(page)
  await answerCurrent(page, true)
  await page.goto('about:blank')
  await page.clock.fastForward('46:00')
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Resultado del simulacro' })).toBeVisible()
  await expect(page.getByText('1/50', { exact: true })).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('examply.progress') ?? '{}').completed['az-900'])).toEqual([1])
  await page.getByRole('button', { name: 'Volver al examen' }).click()
  await expect(page).toHaveURL(az900Path)
})

test('solo una pestaña edita y otra puede retomar al volver al examen', async ({ page, context }) => {
  await page.goto(az900Path)
  await page.getByRole('button', { name: 'Empezar práctica' }).click()
  const other = await context.newPage()
  await other.goto(az900Path)
  await expect(other.getByText(/Examply está activo en otra pestaña/)).toBeVisible()
  await expect(other.getByRole('button', { name: 'Retomar intento' })).toBeDisabled()
  await page.getByRole('button', { name: 'Volver al examen', exact: true }).click()
  await expect(other.getByRole('button', { name: 'Retomar intento' })).toBeEnabled()
  await other.getByRole('button', { name: 'Retomar intento' }).click()
  await expect(other.getByText('Pregunta 1 de 50')).toBeVisible()
})

test('una confirmación de descarte pierde validez si cambia el intento', async ({ page, context }) => {
  await page.goto(az900Path)
  await page.getByRole('button', { name: 'Empezar práctica' }).click()
  await page.getByRole('button', { name: 'Volver al examen', exact: true }).click()
  const other = await context.newPage()
  await other.goto(az900Path)
  await other.getByRole('button', { name: 'Descartar', exact: true }).click()
  await expect(other.getByRole('dialog')).toBeVisible()
  await page.getByRole('button', { name: 'Descartar', exact: true }).click()
  await page.getByRole('button', { name: 'Descartar intento' }).click()
  await startSimulation(page)
  await expect(other.getByRole('dialog')).toHaveCount(0)
  await expect(other.getByText('Simulacro 1 en curso')).toBeVisible()
})

test('permite entregar cuando una escritura grande supera el espacio disponible', async ({ page }) => {
  await page.goto(az900Path)
  await startSimulation(page)
  await page.evaluate(() => {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function(key, value) {
      if (key === 'examply.progress' && value.length > 1000) throw new DOMException('Quota exceeded', 'QuotaExceededError')
      return setItem.call(this, key, value)
    }
  })
  await answerCurrent(page, true)
  await expect(page.getByText(/El navegador no puede guardar el progreso/)).toBeVisible()
  await page.getByRole('button', { name: 'Entregar simulacro' }).click()
  await page.getByRole('button', { name: 'Entregar ahora' }).click()
  await expect(page.getByText('1/50', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('button', { name: 'Retomar intento' })).toHaveCount(0)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('examply.progress') ?? '{}').completed['az-900'])).toEqual([1])
})

test('sin bloqueo de pestañas conserva un intento temporal al navegar por el catálogo', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'locks', { value: undefined }))
  await page.goto(az900Path)
  await page.getByRole('button', { name: 'Empezar práctica' }).click()
  await expect(page.getByText(/El navegador no puede guardar el progreso/)).toBeVisible()
  await page.getByRole('button', { name: 'Marcar pendiente' }).click()
  await page.getByRole('link', { name: 'Examply, catálogo' }).click()
  await page.getByRole('link', { name: /^Redes/ }).click()
  await page.getByRole('link', { name: 'Ir al intento en curso de AZ-900' }).click()
  await page.getByRole('button', { name: 'Retomar intento' }).click()
  await expect(page.getByRole('button', { name: 'Quitar marca de pendiente' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('examply.progress'))).toBeNull()
})
