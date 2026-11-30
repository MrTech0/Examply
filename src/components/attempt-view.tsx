import { useEffect, useId, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronDown,
  Clock3,
  Flag,
  ListChecks,
  X,
} from 'lucide-react'
import { hasCompleteSelection, isCorrect, questionStatus, type AttemptAction } from '../exam/engine'
import type { Attempt } from '../exam/types'
import { cn } from '../lib/utils'
import { AnswerExplanation } from './answer-explanation'
import { Badge } from './ui/badge'
import { Button } from './ui/button'

const statusLabels = { answered: 'respondida', pending: 'pendiente', open: 'sin responder' }

function Countdown({ deadline }: { deadline: number }) {
  const [seconds, setSeconds] = useState(() =>
    Math.max(0, Math.ceil((deadline - Date.now()) / 1000)),
  )

  useEffect(() => {
    const tick = () => setSeconds(Math.max(0, Math.ceil((deadline - Date.now()) / 1000)))
    tick()
    const interval = window.setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      window.clearInterval(interval)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [deadline])

  const display = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-lg border bg-card px-3 py-1.5 text-sm font-bold tabular-nums',
        seconds <= 300 && 'border-destructive text-destructive',
      )}
    >
      <Clock3 className="size-4" aria-hidden="true" />
      <span role="timer" aria-live="off">
        <span className="sr-only">Tiempo restante </span>
        {display}
      </span>
    </div>
  )
}

export function AttemptView({
  attempt,
  onAction,
  onFinish,
}: {
  attempt: Attempt
  onAction: (action: AttemptAction) => void
  onFinish: () => void
}) {
  const { index, questions, answers } = attempt
  const question = questions[index]
  const answer = answers[index]
  const promptRef = useRef<HTMLHeadingElement>(null)
  const summaryId = useId()
  const inputName = useId()
  const isPractice = attempt.set === null
  const complete = hasCompleteSelection(question, answer)
  const correct = answer.confirmed && isCorrect(question, answer)
  const required = question.correct.length
  const domain = attempt.exam.domains.find(({ id }) => id === question.domain)
  const statuses = questions.map((_, position) => questionStatus(attempt, position))
  const answered = statuses.filter((status) => status === 'answered').length
  const pending = statuses.filter((status) => status === 'pending').length
  const nextPending = statuses.findIndex(
    (status, position) => status === 'pending' && position > index,
  )
  const pendingTarget =
    nextPending === -1
      ? statuses.findIndex((status, position) => status === 'pending' && position !== index)
      : nextPending

  useEffect(() => {
    promptRef.current?.focus()
  }, [index])

  function toggleOption(option: number) {
    const options =
      required === 1
        ? [option]
        : answer.selected.includes(option)
          ? answer.selected.filter((value) => value !== option)
          : [...answer.selected, option]
    onAction({ type: 'select', options })
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="secondary" className="px-2.5 py-1 font-semibold">
            {attempt.exam.id.toUpperCase()}
          </Badge>
          <span className="font-semibold">
            {isPractice ? 'Modo práctica' : `Simulacro ${attempt.set}`}
          </span>
          {isPractice && (
            <span className="text-sm text-muted-foreground">· Sin límite de tiempo</span>
          )}
        </div>
        {attempt.deadline !== null && <Countdown deadline={attempt.deadline} />}
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <article className="min-w-0 rounded-2xl border bg-card p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            <span className="font-semibold text-primary">
              Pregunta {index + 1} de {questions.length}
            </span>
            {domain && <span className="text-muted-foreground">{domain.label}</span>}
          </div>
          <h1
            ref={promptRef}
            data-view-heading
            tabIndex={-1}
            className="mt-3 text-xl leading-snug font-bold tracking-tight sm:text-2xl"
          >
            {question.prompt}
          </h1>

          <fieldset className="mt-5 min-w-0" aria-describedby={summaryId}>
            <legend id={summaryId} className="text-sm font-medium text-muted-foreground">
              {required === 1
                ? 'Selecciona una opción.'
                : `Selecciona ${required} opciones (${answer.selected.length}/${required}).`}
            </legend>
            <div className="mt-2.5 grid gap-2">
              {question.options.map((option, optionIndex) => {
                const id = `${inputName}-${optionIndex}`
                const selected = answer.selected.includes(optionIndex)
                const solution = question.correct.includes(optionIndex)
                return (
                  <label
                    key={id}
                    htmlFor={id}
                    className="answer-option flex min-h-12 items-center gap-3 rounded-xl border px-3 py-2.5 leading-relaxed hover:bg-accent/55 sm:px-4"
                  >
                    <input
                      id={id}
                      name={inputName}
                      className="size-[1.125rem] shrink-0"
                      type={required === 1 ? 'radio' : 'checkbox'}
                      checked={selected}
                      disabled={answer.confirmed || (required > 1 && complete && !selected)}
                      onChange={() => toggleOption(optionIndex)}
                    />
                    <span className="min-w-0 flex-1 text-sm sm:text-base">{option.text}</span>
                    {answer.confirmed && !correct && solution && (
                      <Check
                        className="size-4 shrink-0 text-success"
                        aria-label="Opción correcta"
                      />
                    )}
                    {answer.confirmed && selected && !solution && (
                      <X
                        className="size-4 shrink-0 text-destructive"
                        aria-label="Opción incorrecta"
                      />
                    )}
                  </label>
                )
              })}
            </div>
          </fieldset>

          {!answer.confirmed && answer.selected.length > 0 && (
            <Button
              className="mt-2 px-0 text-muted-foreground"
              variant="ghost"
              onClick={() => onAction({ type: 'select', options: [] })}
            >
              Quitar respuesta
            </Button>
          )}

          <div role="status" className={cn(answer.confirmed && 'mt-4')}>
            {answer.confirmed && (
              <strong
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-sm',
                  correct
                    ? 'bg-success-surface text-success'
                    : 'bg-incorrect-surface text-destructive',
                )}
              >
                {correct ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <X className="size-4" aria-hidden="true" />
                )}
                {correct ? 'Respuesta correcta' : 'Respuesta incorrecta'}
              </strong>
            )}
          </div>
          {answer.confirmed &&
            (correct ? (
              <details key={question.id} className="mt-3 rounded-xl border bg-background px-3 py-2">
                <summary className="flex min-h-7 items-center gap-2 text-sm font-semibold text-primary">
                  <ChevronDown className="size-4" aria-hidden="true" /> Ver explicación
                </summary>
                <AnswerExplanation question={question} answer={answer} />
              </details>
            ) : (
              <AnswerExplanation question={question} answer={answer} />
            ))}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => onAction({ type: 'go', index: index - 1 })}
                disabled={index === 0}
              >
                <ArrowLeft aria-hidden="true" /> Anterior
              </Button>
              <Button
                variant="outline"
                onClick={() => onAction({ type: 'go', index: index + 1 })}
                disabled={index === questions.length - 1}
              >
                Siguiente <ArrowRight aria-hidden="true" />
              </Button>
            </div>
            {isPractice && !answer.confirmed && (
              <Button onClick={() => onAction({ type: 'confirm' })} disabled={!complete}>
                Comprobar respuesta
              </Button>
            )}
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Button
              variant="ghost"
              className={cn('text-muted-foreground', answer.pending && 'text-pending')}
              disabled={statuses[index] === 'answered'}
              onClick={() => onAction({ type: 'toggle-pending' })}
            >
              <Bookmark className={answer.pending ? 'fill-current' : ''} aria-hidden="true" />{' '}
              {answer.pending ? 'Quitar marca de pendiente' : 'Marcar pendiente'}
            </Button>
            {pendingTarget >= 0 && (
              <Button
                variant="ghost"
                onClick={() => onAction({ type: 'go', index: pendingTarget })}
              >
                Ir a una pendiente <ArrowRight aria-hidden="true" />
              </Button>
            )}
          </div>
        </article>

        <aside
          className="rounded-2xl border bg-card p-5 shadow-sm"
          aria-labelledby="navigation-title"
        >
          <h2 id="navigation-title" className="flex items-center gap-2 text-base font-bold">
            <ListChecks className="size-5 text-primary" aria-hidden="true" /> Navegación
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {answered} respondidas · {pending} pendientes
          </p>
          <nav aria-label="Ir a una pregunta" className="mt-3">
            <ol className="grid grid-cols-8 gap-1.5" role="list">
              {statuses.map((status, position) => (
                <li key={questions[position].id}>
                  <button
                    type="button"
                    aria-current={position === index ? 'step' : undefined}
                    aria-label={`Pregunta ${position + 1}, ${statusLabels[status]}`}
                    className={cn(
                      'relative grid min-h-8 w-full place-items-center rounded-md border text-xs font-semibold tabular-nums hover:bg-accent',
                      status === 'answered' &&
                        'border-success-border bg-success-surface text-success',
                      status === 'pending' &&
                        'border-pending-border bg-pending-surface text-pending',
                      position === index && 'border-primary ring-1 ring-primary',
                    )}
                    onClick={() => onAction({ type: 'go', index: position })}
                  >
                    {position + 1}
                    {status === 'answered' && (
                      <Check
                        className="absolute right-0.5 bottom-0.5 size-2.5"
                        aria-hidden="true"
                      />
                    )}
                    {status === 'pending' && (
                      <Bookmark
                        className="absolute right-0.5 bottom-0.5 size-2.5"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              ))}
            </ol>
          </nav>
          <Button className="mt-4 w-full" variant="outline" onClick={onFinish}>
            <Flag aria-hidden="true" /> {isPractice ? 'Finalizar práctica' : 'Entregar simulacro'}
          </Button>
        </aside>
      </div>
    </div>
  )
}
