import { questionSchema, type ExamDefinition, type Question } from '../exam/types'

export function catalogErrors(
  exam: ExamDefinition,
  bank: readonly Question[],
  officialSourceHosts: readonly string[],
) {
  const errors: string[] = []
  const ids = new Set<string>()
  const prompts = new Set<string>()
  const allowedDomains = new Set(exam.domains.map(({ id }) => id))

  for (const question of bank) {
    const { id, domain, set, prompt, sources } = question
    if (!questionSchema.safeParse(question).success) errors.push(`${id}: estructura inválida`)
    if (ids.has(id)) errors.push(`${id}: identificador duplicado`)
    ids.add(id)
    const normalized = prompt.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('es')
    if (prompts.has(normalized)) errors.push(`${id}: enunciado duplicado`)
    prompts.add(normalized)
    if (!allowedDomains.has(domain) || !exam.sets.includes(set))
      errors.push(`${id}: simulacro o dominio desconocido`)
    if (
      sources.some(
        ({ url }) => !URL.canParse(url) || !officialSourceHosts.includes(new URL(url).hostname),
      )
    ) {
      errors.push(`${id}: la fuente debe pertenecer a la documentación oficial del examen`)
    }
    if (
      new Set(question.options.map(({ text }) => text.trim().toLocaleLowerCase('es'))).size !==
      question.options.length
    ) {
      errors.push(`${id}: opciones repetidas`)
    }
  }

  for (const set of exam.sets) {
    const questions = bank.filter((item) => item.set === set)
    if (questions.length !== exam.questionsPerAttempt)
      errors.push(`Simulacro ${set}: total incorrecto`)
    for (const { id, quota, minPercent, maxPercent } of exam.domains) {
      const count = questions.filter((item) => item.domain === id).length
      const percent = (count * 100) / exam.questionsPerAttempt
      if (count !== quota || percent < minPercent || percent > maxPercent) {
        errors.push(`Simulacro ${set}: reparto incorrecto en ${id}`)
      }
    }
  }
  return errors
}
