import { questionSchema, type ExamDefinition, type Question } from '../exam/types'

export function catalogErrors(
  exam: ExamDefinition,
  bank: readonly Question[],
  officialSourceHosts: readonly string[],
) {
  const errors: string[] = []
  const ids = new Set<string>()
  const prompts = new Set<string>()
  const domains = new Map(exam.domains.map((domain) => [domain.id, domain]))
  const sets = new Set<number | null>(exam.sets)
  if (exam.separatePractice) sets.add(null)

  for (const question of bank) {
    const { id, domain, set, prompt, sources } = question
    if (!questionSchema.safeParse(question).success) errors.push(`${id}: estructura inválida`)
    if (ids.has(id)) errors.push(`${id}: identificador duplicado`)
    ids.add(id)
    const normalized = prompt.normalize('NFKC').trim().replace(/\s+/g, ' ').toLocaleLowerCase('es')
    if (prompts.has(normalized)) errors.push(`${id}: enunciado duplicado`)
    prompts.add(normalized)
    const definition = domains.get(domain)
    if (!definition || !sets.has(set)) errors.push(`${id}: banco o dominio desconocido`)
    if (definition?.objectives && !definition.objectives.includes(question.skill))
      errors.push(`${id}: objetivo desconocido en ${domain}`)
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

  for (const set of sets) {
    const label = set === null ? 'Práctica' : `Simulacro ${set}`
    const questions = bank.filter((item) => item.set === set)
    if (questions.length !== exam.questionsPerAttempt) errors.push(`${label}: total incorrecto`)
    for (const { id, quota, minPercent, maxPercent, objectives } of exam.domains) {
      const byDomain = questions.filter((item) => item.domain === id)
      const percent = (byDomain.length * 100) / exam.questionsPerAttempt
      if (
        byDomain.length !== quota ||
        (minPercent !== undefined && percent < minPercent) ||
        (maxPercent !== undefined && percent > maxPercent)
      ) {
        errors.push(`${label}: reparto incorrecto en ${id}`)
      }
      for (const objective of objectives ?? []) {
        if (!byDomain.some((question) => question.skill === objective))
          errors.push(`${label}: falta el objetivo ${objective}`)
      }
    }
  }
  return errors
}
