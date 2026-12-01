import { describe, expect, it } from 'vitest'
import {
  applyAction,
  createAttempt,
  finishAttempt,
  gradeAttempt,
  isExpired,
  questionStatus,
} from './engine'
import { hasCompleteSelection, progressSchema, type ExamDefinition, type Question } from './types'

const minute = 60_000
const definition: ExamDefinition = {
  id: 'sample',
  title: 'Ejemplo',
  provider: 'Ejemplo',
  version: '1',
  durationMinutes: 45,
  questionsPerAttempt: 2,
  sets: [1, 2],
  domains: [
    { id: 'one', label: 'Uno', quota: 1, minPercent: 50, maxPercent: 50 },
    { id: 'two', label: 'Dos', quota: 1, minPercent: 50, maxPercent: 50 },
  ],
}

function makeQuestion(set: number | null, domain: string, correct: number[]): Question {
  return {
    id: `${set}-${domain}`,
    set,
    domain,
    skill: 'Habilidad',
    prompt: `Pregunta ${set} ${domain}`,
    options: ['A', 'B', 'C'].map((text) => ({ text, rationale: 'Explicación' })),
    correct,
    sources: [{ label: 'Learn', url: 'https://learn.microsoft.com/' }],
  }
}

const questions = [1, 2].flatMap((set) => [
  makeQuestion(set, 'one', [0, 1]),
  makeQuestion(set, 'two', [2]),
])
const attempt = (set: number | null = null) =>
  createAttempt(definition, questions, set, 1000, 'test-attempt', () => 0.99)

describe('intentos', () => {
  it('elige las cuotas por dominio para práctica y un conjunto fijo para simulacro', () => {
    expect(attempt().questions.map(({ domain }) => domain)).toEqual(['one', 'two'])
    expect(attempt().deadline).toBeNull()
    expect(attempt(2).questions.map(({ id }) => id)).toEqual(['2-one', '2-two'])
    expect(attempt(2).deadline).toBe(1000 + 45 * minute)
  })

  it('reserva las preguntas de simulacro cuando el examen tiene un banco de práctica propio', () => {
    const exam = { ...definition, separatePractice: true }
    const bank = [...questions, makeQuestion(null, 'one', [0]), makeQuestion(null, 'two', [1])]
    const practice = createAttempt(exam, bank, null, 1000, 'practice', () => 0.99)
    const simulation = createAttempt(exam, bank, 1, 1000, 'simulation', () => 0.99)
    expect(practice.questions.map(({ set }) => set)).toEqual([null, null])
    expect(simulation.questions.map(({ set }) => set)).toEqual([1, 1])
    expect(() => createAttempt(exam, questions, null, 1000, 'incomplete')).toThrow(
      'El banco no tiene suficientes preguntas',
    )
  })

  it('conserva selecciones parciales y marcas al navegar hasta confirmar', () => {
    let current = applyAction(attempt(), { type: 'toggle-pending' }, 2000)
    current = applyAction(current, { type: 'select', options: [0] }, 2000)
    current = applyAction(current, { type: 'confirm' }, 2000)
    expect(questionStatus(current, 0)).toBe('pending')
    current = applyAction(current, { type: 'go', index: 1 }, 2000)
    current = applyAction(current, { type: 'go', index: 0 }, 2000)
    expect(current.answers[0].selected).toEqual([0])
    current = applyAction(current, { type: 'select', options: [1, 0] }, 2000)
    current = applyAction(current, { type: 'confirm' }, 2000)
    expect(questionStatus(current, 0)).toBe('answered')
    expect(current.answers[0].pending).toBe(false)
    expect(applyAction(current, { type: 'select', options: [2, 1] }, 3000)).toBe(current)
    expect(gradeAttempt(current, 'submitted').counts).toEqual({
      correct: 1,
      incorrect: 0,
      unanswered: 1,
    })
  })

  it('permite cambiar y borrar respuestas en simulacro y califica las incompletas como omitidas', () => {
    let current = applyAction(attempt(1), { type: 'select', options: [1, 2] }, 2000)
    expect(gradeAttempt(current, 'submitted').counts.incorrect).toBe(1)
    current = applyAction(current, { type: 'select', options: [1] }, 3000)
    expect(gradeAttempt(current, 'submitted').counts.unanswered).toBe(2)
    expect(applyAction(current, { type: 'select', options: [] }, 3000).answers[0].selected).toEqual(
      [],
    )
  })

  it.each([{ type: 'order' }, { type: 'match', rows: ['A', 'B', 'C'] }] as const)(
    'guarda posiciones parciales y corrige por posición en $type',
    (format) => {
      const question: Question = {
        ...makeQuestion(1, 'one', [2, 0, 1]),
        interaction: format.type === 'match' ? { ...format, rows: [...format.rows] } : format,
      }
      const bank = [question, ...questions.filter(({ id }) => id !== question.id)]
      let current = createAttempt(definition, bank, 1, 1000, 'test', () => 0.99)
      current = applyAction(current, { type: 'toggle-pending' }, 2000)
      current = applyAction(current, { type: 'select', options: [-1, 0, -1] }, 2000)
      expect(hasCompleteSelection(question, current.answers[0])).toBe(false)
      expect(questionStatus(current, 0)).toBe('pending')
      expect(gradeAttempt(current, 'submitted').counts.unanswered).toBe(2)
      const saved = progressSchema.parse({ version: 1, active: current, completed: {} })
      expect(saved.active?.answers[0].selected).toEqual([-1, 0, -1])
      expect(applyAction(current, { type: 'select', options: [0, 0, 1] }, 2000)).toBe(current)
      current = applyAction(current, { type: 'select', options: [0, 1, 2] }, 2000)
      expect(gradeAttempt(current, 'submitted').counts.incorrect).toBe(1)
      current = applyAction(current, { type: 'select', options: [2, 0, 1] }, 2000)
      expect(gradeAttempt(current, 'submitted').counts.correct).toBe(1)
      expect(current.answers[0].pending).toBe(false)
    },
  )

  it('rechaza las respuestas exactamente en el vencimiento y registra el simulacro una vez', () => {
    const expiry = 1000 + 45 * minute
    const current = applyAction(attempt(1), { type: 'select', options: [0, 1] }, expiry - 1)
    expect(isExpired(current, expiry - 1)).toBe(false)
    expect(isExpired(current, expiry)).toBe(true)
    expect(applyAction(current, { type: 'select', options: [] }, expiry)).toBe(current)
    const { next, result } = finishAttempt(
      { version: 1, active: current, completed: { sample: [1] } },
      'expired',
    )
    expect(next).toEqual({ version: 1, active: null, completed: { sample: [1] } })
    expect(result?.counts.correct).toBe(1)
    expect(finishAttempt(next, 'expired').result).toBeNull()
  })
})
