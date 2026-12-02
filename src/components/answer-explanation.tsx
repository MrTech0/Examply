import { Check, ExternalLink, X } from 'lucide-react'
import type { Answer, Question } from '../exam/types'

export function AnswerExplanation({ question, answer }: { question: Question; answer: Answer }) {
  const { interaction, options, correct } = question
  const explained = interaction ? correct : options.map((_, index) => index)
  return (
    <div className="space-y-4 pt-3 text-sm leading-6">
      <ul className="space-y-2.5">
        {explained.map((index, position) => {
          const option = options[index]
          const isSolution = correct.includes(index)
          const label =
            interaction?.type === 'match' ? interaction.rows[position] : `Paso ${position + 1}`
          const userChoice = options[answer.selected[position]]
          const Icon = isSolution ? Check : X
          return (
            <li key={option.text} className="flex gap-2.5">
              <Icon
                className={
                  isSolution
                    ? 'mt-1 size-4 shrink-0 text-success'
                    : 'mt-1 size-4 shrink-0 text-muted-foreground'
                }
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">
                  {interaction && <span className="text-muted-foreground">{label} → </span>}
                  {option.text}
                  {!interaction && (
                    <span className="ml-2 font-normal text-muted-foreground">
                      {isSolution ? '· Correcta' : '· Incorrecta'}
                      {answer.selected.includes(index) ? ' · Tu selección' : ''}
                    </span>
                  )}
                </p>
                <p className="text-muted-foreground">{option.rationale}</p>
                {interaction && userChoice && userChoice !== option && (
                  <p className="text-muted-foreground">Tu selección fue «{userChoice.text}».</p>
                )}
              </div>
            </li>
          )
        })}
      </ul>
      <ul className="space-y-2 border-t pt-3">
        {question.sources.map((source) => (
          <li key={source.url}>
            <a
              className="inline-flex items-baseline gap-1.5 font-semibold text-primary underline-offset-4 hover:underline"
              href={source.url}
              target="_blank"
              rel="noreferrer"
            >
              <span>
                {source.label}
                {source.url.startsWith('https://learn.microsoft.com/') && (
                  <span className="font-normal"> · Microsoft Learn</span>
                )}
              </span>
              <ExternalLink className="relative top-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span className="sr-only"> (abre una pestaña nueva)</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}
