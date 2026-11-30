import { expect, it } from 'vitest'
import { questionBank } from './az-900/bank'
import { exam, officialSourceHosts } from './az-900/config'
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
