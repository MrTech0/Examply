import { z } from 'zod'

const nonempty = z.string().trim().min(1)
const count = z.number().int().nonnegative()
const identifier = z.string().regex(/^[a-z0-9][a-z0-9-]*$/)

const sourceSchema = z.object({
  label: nonempty,
  url: z.url({ protocol: /^https$/ }),
})

const interactionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('order') }),
  z.object({ type: z.literal('match'), rows: z.array(nonempty).min(2) }),
])

export const unfilledOption = -1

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
    interaction: interactionSchema.optional(),
  })
  .refine(
    ({ options, correct, interaction }) =>
      new Set(correct).size === correct.length &&
      correct.every((index) => index < options.length) &&
      (interaction ? correct.length === options.length : correct.length < options.length) &&
      (interaction?.type !== 'match' ||
        (interaction.rows.length === options.length &&
          new Set(interaction.rows).size === interaction.rows.length)),
    'La solución debe corresponder al formato y a las opciones de la pregunta',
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
  selected: z.array(z.number().int().min(unfilledOption)),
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
          isValidSelection(question, selected) &&
          (!confirmed || hasCompleteSelection(question, { selected }))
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

export function isValidSelection(question: Question, selected: readonly number[]) {
  const { correct, interaction, options } = question
  const chosen = interaction ? selected.filter((option) => option !== unfilledOption) : selected
  return (
    (interaction
      ? selected.length === 0 || selected.length === correct.length
      : selected.length <= correct.length) &&
    new Set(chosen).size === chosen.length &&
    chosen.every((option) => Number.isInteger(option) && option >= 0 && option < options.length)
  )
}

export function hasCompleteSelection(question: Question, { selected }: Pick<Answer, 'selected'>) {
  return selected.length === question.correct.length && !selected.includes(unfilledOption)
}
