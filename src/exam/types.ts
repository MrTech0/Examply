import { z } from 'zod'

const nonempty = z.string().trim().min(1)
const count = z.number().int().nonnegative()
const identifier = z.string().regex(/^[a-z0-9][a-z0-9-]*$/)

const sourceSchema = z.object({
  label: nonempty,
  url: z.url({ protocol: /^https$/ }),
})

export const questionSchema = z
  .object({
    id: identifier,
    set: count.positive().nullable(),
    domain: identifier,
    skill: nonempty,
    prompt: nonempty,
    options: z.array(z.object({ text: nonempty, rationale: nonempty })).min(2),
    correct: z.array(count).min(1),
    sources: z.array(sourceSchema).min(1),
  })
  .refine(
    ({ options, correct }) =>
      new Set(correct).size === correct.length &&
      correct.length < options.length &&
      correct.every((index) => index < options.length),
    'La solución debe identificar un subconjunto válido de opciones',
  )

const domainSchema = z
  .object({
    id: identifier,
    label: nonempty,
    quota: count.positive(),
    minPercent: count.max(100).optional(),
    maxPercent: count.max(100).optional(),
    objectives: z.array(nonempty).min(1).optional(),
  })
  .refine(
    ({ minPercent, maxPercent }) =>
      minPercent === undefined
        ? maxPercent === undefined
        : maxPercent !== undefined && minPercent <= maxPercent,
    'La ponderación oficial debe indicar un intervalo completo',
  )

const examDefinitionSchema = z.object({
  id: identifier,
  title: nonempty,
  provider: nonempty,
  version: nonempty,
  durationMinutes: count.positive(),
  questionsPerAttempt: count.positive(),
  sets: z.array(count.positive()).min(1),
  separatePractice: z.boolean().optional(),
  domains: z.array(domainSchema).min(1),
})

const answerSchema = z.object({
  selected: z.array(count),
  confirmed: z.boolean(),
  pending: z.boolean(),
})

const attemptSchema = z
  .object({
    id: nonempty,
    exam: examDefinitionSchema,
    set: count.positive().nullable(),
    deadline: count.nullable(),
    questions: z.array(questionSchema).min(1),
    answers: z.array(answerSchema),
    index: count,
  })
  .refine(
    (attempt) =>
      attempt.index < attempt.questions.length &&
      attempt.questions.length === attempt.exam.questionsPerAttempt &&
      attempt.answers.length === attempt.questions.length &&
      attempt.questions.every(({ set }) =>
        attempt.set === null && !attempt.exam.separatePractice ? set !== null : set === attempt.set,
      ) &&
      (attempt.set === null
        ? attempt.deadline === null
        : attempt.deadline !== null && attempt.exam.sets.includes(attempt.set)) &&
      attempt.answers.every(({ selected, confirmed }, index) => {
        const question = attempt.questions[index]
        return (
          new Set(selected).size === selected.length &&
          selected.length <= question.correct.length &&
          selected.every((option) => option < question.options.length) &&
          (!confirmed || selected.length === question.correct.length)
        )
      }),
    'El intento guardado contiene datos incoherentes',
  )

export const progressMetadataSchema = z.object({
  version: z.literal(1),
  completed: z.record(identifier, z.array(count.positive())),
})

export const progressSchema = progressMetadataSchema.extend({ active: attemptSchema.nullable() })

export type ExamDefinition = z.infer<typeof examDefinitionSchema>
export type Question = z.infer<typeof questionSchema>
export type Answer = z.infer<typeof answerSchema>
export type Attempt = z.infer<typeof attemptSchema>
export type Progress = z.infer<typeof progressSchema>
export type QuestionStatus = 'answered' | 'pending' | 'open'
export type Outcome = 'correct' | 'incorrect' | 'unanswered'
export type FinishReason = 'submitted' | 'expired'
