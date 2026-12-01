import { expect, it } from 'vitest'
import { questionBank } from './az-900/bank'
import { exam, officialSourceHosts } from './az-900/config'
import { questionBank as ccstBank } from './ccst-it-support/bank'
import { exam as ccstExam, officialSourceHosts as ccstSourceHosts } from './ccst-it-support/config'
import { resolveStudyPath } from './study-catalog'
import { catalogErrors } from './validate'
import { createAttempt } from '../exam/engine'

it('contiene cinco simulacros completos con 250 preguntas distintas', () => {
  expect(questionBank).toHaveLength(250)
  expect(catalogErrors(exam, questionBank, officialSourceHosts)).toEqual([])
  expect(questionBank.some((question) => question.correct.length > 1)).toBe(true)
  const ids = exam.sets.flatMap((set) =>
    createAttempt(exam, questionBank, set, 0, `test-${set}`).questions.map(
      (question) => question.id,
    ),
  )
  expect(ids).toHaveLength(250)
  expect(new Set(ids).size).toBe(250)
})

it('selecciona 50 preguntas distintas para practicar con el reparto oficial', () => {
  const practice = createAttempt(exam, questionBank, null, 0, 'test-practice')
  expect(new Set(practice.questions.map(({ id }) => id)).size).toBe(50)
  expect(
    exam.domains.map(
      (domain) => practice.questions.filter((question) => question.domain === domain.id).length,
    ),
  ).toEqual([14, 19, 17])
})

it('valida los cinco simulacros del CCST y separa sus 50 preguntas de práctica', async () => {
  const entry = resolveStudyPath('redes/cisco/100-140')?.at(-1)
  expect(entry?.kind).toBe('exam')
  if (entry?.kind !== 'exam') throw new Error('No se encontró el CCST IT Support')
  expect(entry.definition).toBe(ccstExam)
  expect(await entry.loadQuestions()).toBe(ccstBank)

  expect(ccstBank).toHaveLength(300)
  expect(catalogErrors(ccstExam, ccstBank, ccstSourceHosts)).toEqual([])

  const practice = createAttempt(ccstExam, ccstBank, null, 0, 'ccst-practice')
  const simulations = ccstExam.sets.map((set) =>
    createAttempt(ccstExam, ccstBank, set, 0, `ccst-${set}`),
  )

  expect(practice.deadline).toBeNull()
  expect(practice.questions).toHaveLength(50)
  expect(practice.questions.every(({ set }) => set === null)).toBe(true)
  for (const simulation of simulations) {
    expect(simulation.deadline).toBe(50 * 60_000)
    expect(simulation.questions).toHaveLength(50)
    expect(simulation.questions.every(({ set }) => set === simulation.set)).toBe(true)
  }

  const selectedQuestions = [practice, ...simulations].flatMap(({ questions }) => questions)
  expect(new Set(selectedQuestions.map(({ id }) => id)).size).toBe(300)
})
