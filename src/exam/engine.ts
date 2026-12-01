import {
  hasCompleteSelection,
  isValidSelection,
  type Answer,
  type Attempt,
  type ExamDefinition,
  type FinishReason,
  type Outcome,
  type Progress,
  type Question,
  type QuestionStatus,
} from './types'

export type AttemptAction =
  | { type: 'go'; index: number }
  | { type: 'select'; options: number[] }
  | { type: 'toggle-pending' }
  | { type: 'confirm' }

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1))
    const item = copy[index]
    copy[index] = copy[other]
    copy[other] = item
  }
  return copy
}

export function createAttempt(
  exam: ExamDefinition,
  bank: readonly Question[],
  set: number | null,
  now: number,
  id: string,
  random = Math.random,
): Attempt {
  if (set !== null && !exam.sets.includes(set)) throw new Error('Simulacro desconocido')
  const pool = shuffle(
    bank.filter((question) =>
      set === null && !exam.separatePractice ? question.set !== null : question.set === set,
    ),
    random,
  )
  const interactive = [
    pool.find(({ interaction }) => interaction?.type === 'order'),
    pool.find(({ interaction }) => interaction?.type === 'match'),
  ]
  const questions = shuffle(
    exam.domains.flatMap(({ id: domain, quota, objectives }) => {
      const required = interactive.filter(
        (question): question is Question => question?.domain === domain,
      )
      const regular = pool.filter((question) => question.domain === domain && !question.interaction)
      for (const objective of objectives ?? []) {
        if (required.some(({ skill }) => skill === objective)) continue
        const index = regular.findIndex(({ skill }) => skill === objective)
        if (index >= 0) required.push(...regular.splice(index, 1))
      }
      if (required.length > quota) throw new Error('El banco supera la cuota del dominio')
      return [...required, ...regular.slice(0, quota - required.length)]
    }),
    random,
  )

  if (questions.length !== exam.questionsPerAttempt)
    throw new Error('El banco no tiene suficientes preguntas')

  return {
    id,
    exam,
    set,
    index: 0,
    questions,
    deadline: set === null ? null : now + exam.durationMinutes * 60_000,
    answers: questions.map(() => ({ selected: [], confirmed: false, pending: false })),
  }
}

export function isExpired(attempt: Attempt, now: number) {
  return attempt.deadline !== null && now >= attempt.deadline
}

export function questionStatus(attempt: Attempt, index: number): QuestionStatus {
  const answer = attempt.answers[index]
  const answered =
    attempt.set === null ? answer.confirmed : hasCompleteSelection(attempt.questions[index], answer)
  if (answered) return 'answered'
  return answer.pending ? 'pending' : 'open'
}

export function applyAction(attempt: Attempt, action: AttemptAction, now: number): Attempt {
  if (isExpired(attempt, now)) return attempt
  if (action.type === 'go') {
    const { index } = action
    return Number.isInteger(index) &&
      index >= 0 &&
      index < attempt.questions.length &&
      index !== attempt.index
      ? { ...attempt, index }
      : attempt
  }

  const { index } = attempt
  const question = attempt.questions[index]
  const answer = attempt.answers[index]
  let next: Answer

  switch (action.type) {
    case 'toggle-pending':
      if (questionStatus(attempt, index) === 'answered') return attempt
      next = { ...answer, pending: !answer.pending }
      break
    case 'confirm':
      if (attempt.set !== null || answer.confirmed || !hasCompleteSelection(question, answer))
        return attempt
      next = { ...answer, confirmed: true, pending: false }
      break
    case 'select': {
      const selected = question.interaction
        ? [...action.options]
        : [...new Set(action.options)].sort((left, right) => left - right)
      if (answer.confirmed || !isValidSelection(question, selected)) return attempt
      next = { ...answer, selected }
      if (attempt.set !== null && hasCompleteSelection(question, next)) next.pending = false
      break
    }
  }

  const answers = [...attempt.answers]
  answers[index] = next
  return { ...attempt, answers }
}

export function isCorrect(question: Question, answer: Answer) {
  return (
    hasCompleteSelection(question, answer) &&
    question.correct.every((option, position) =>
      question.interaction
        ? answer.selected[position] === option
        : answer.selected.includes(option),
    )
  )
}

export function gradeAttempt(attempt: Attempt, reason: FinishReason) {
  const counts: Record<Outcome, number> = { correct: 0, incorrect: 0, unanswered: 0 }
  const entries = attempt.questions.map((question, index) => {
    const answer = attempt.answers[index]
    let outcome: Outcome = 'unanswered'
    if (questionStatus(attempt, index) === 'answered')
      outcome = isCorrect(question, answer) ? 'correct' : 'incorrect'
    counts[outcome]++
    return { question, answer, index, outcome }
  })
  const domains = attempt.exam.domains.map((domain) => {
    const items = entries.filter(({ question }) => question.domain === domain.id)
    return {
      ...domain,
      total: items.length,
      correct: items.filter(({ outcome }) => outcome === 'correct').length,
    }
  })
  return { attempt, reason, counts, entries, domains }
}

export type AttemptResult = ReturnType<typeof gradeAttempt>

export function finishAttempt(progress: Progress, reason: FinishReason) {
  if (!progress.active) return { next: progress, result: null }
  const { active } = progress
  const completed = { ...progress.completed }
  if (active.set !== null) {
    completed[active.exam.id] = [...new Set([...(completed[active.exam.id] ?? []), active.set])]
  }
  return { next: { ...progress, active: null, completed }, result: gradeAttempt(active, reason) }
}
