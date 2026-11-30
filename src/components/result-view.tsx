import { ArrowLeft, CheckCircle2, ChevronDown, ClipboardCheck, Minus, XCircle } from 'lucide-react'
import { useState } from 'react'
import type { AttemptResult } from '../exam/engine'
import type { Outcome } from '../exam/types'
import { AnswerExplanation } from './answer-explanation'
import { Badge } from './ui/badge'
import { Button } from './ui/button'

const outcomeStyles = {
  correct: { title: 'Correcta', icon: CheckCircle2, color: 'text-success' },
  incorrect: { title: 'Incorrecta', icon: XCircle, color: 'text-destructive' },
  unanswered: { title: 'Sin responder', icon: Minus, color: 'text-muted-foreground' },
}

const filters = [
  { id: 'all', label: 'Todas' },
  { id: 'incorrect', label: 'Incorrectas' },
  { id: 'unanswered', label: 'Sin responder' },
] as const

export function ResultView({ result, onExit }: { result: AttemptResult; onExit: () => void }) {
  const [filter, setFilter] = useState<Outcome | 'all'>('all')
  const { attempt, counts, domains, entries } = result
  const visible = entries.filter(({ outcome }) => filter === 'all' || outcome === filter)

  return (
    <div className="space-y-5">
      <section className="hero-surface rounded-[1.5rem] border border-hero-border p-5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
              <ClipboardCheck className="size-5" aria-hidden="true" />
            </span>
            {result.reason === 'expired' && (
              <Badge
                className="border-pending-border bg-pending-surface text-pending"
                variant="outline"
              >
                Tiempo agotado
              </Badge>
            )}
          </div>
          <Button onClick={onExit} variant="outline">
            <ArrowLeft aria-hidden="true" /> Volver al inicio
          </Button>
        </div>
        <h1
          data-view-heading
          tabIndex={-1}
          className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl"
        >
          {attempt.set === null ? 'Resultado de la práctica' : 'Resultado del simulacro'}
        </h1>
        <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <p className="text-5xl font-bold tracking-tight text-primary tabular-nums">
            {counts.correct}/{entries.length}
          </p>
          <p className="text-muted-foreground">respuestas correctas</p>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {counts.incorrect} incorrectas · {counts.unanswered} sin responder
        </p>
      </section>

      <section className="rounded-2xl border bg-card p-5 sm:p-6" aria-labelledby="by-domain">
        <h2 id="by-domain" className="text-xl font-bold tracking-tight">
          Resultado por dominio
        </h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {domains.map((domain) => (
            <div key={domain.id} className="rounded-xl border p-4">
              <p className="min-h-10 text-sm font-semibold" id={`label-${domain.id}`}>
                {domain.label}
              </p>
              <p className="mt-1 text-xl font-bold tabular-nums">
                {domain.correct}/{domain.total}
              </p>
              {domain.total > 0 && (
                <progress
                  className="domain-progress mt-2"
                  aria-labelledby={`label-${domain.id}`}
                  value={domain.correct}
                  max={domain.total}
                />
              )}
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby="review-heading" className="rounded-2xl border bg-card p-5 sm:p-6">
        <h2 id="review-heading" className="text-xl font-bold tracking-tight">
          Revisa tus respuestas
        </h2>
        <div
          className="mt-3 flex flex-wrap gap-2"
          role="group"
          aria-label="Filtrar preguntas por resultado"
        >
          {filters.map(({ id, label }) => (
            <Button
              key={id}
              variant={filter === id ? 'secondary' : 'outline'}
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
            >
              {label}
            </Button>
          ))}
        </div>
        <div className="mt-4 space-y-2">
          {visible.length === 0 && (
            <p className="text-sm text-muted-foreground">No hay preguntas con este resultado.</p>
          )}
          {visible.map(({ question, answer, index, outcome }) => {
            const { title, icon: Icon, color } = outcomeStyles[outcome]
            return (
              <details
                key={question.id}
                className="rounded-xl border px-3.5 py-2.5 open:bg-background"
              >
                <summary className="flex min-h-8 items-center gap-2.5 text-sm font-semibold sm:gap-3">
                  <Icon className={`size-4 shrink-0 ${color}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="text-muted-foreground">{index + 1}. </span>
                    {question.prompt}
                  </span>
                  <span className={`text-xs ${color}`}>{title}</span>
                  <ChevronDown
                    className="size-4 shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  />
                </summary>
                <AnswerExplanation question={question} answer={answer} />
              </details>
            )
          })}
        </div>
      </section>
    </div>
  )
}
