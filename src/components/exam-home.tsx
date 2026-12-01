import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Check,
  Clock3,
  Cloud,
  Layers3,
  Play,
  ShieldCheck,
  Timer,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { Attempt, ExamDefinition } from '../exam/types'
import { Badge } from './ui/badge'
import { Button } from './ui/button'

const domainIcons = [Cloud, Layers3, ShieldCheck]

type Props = {
  exam: ExamDefinition
  active: Attempt | null
  hasOtherAttempt: boolean
  completed: number[]
  busy: boolean
  starting: boolean
  onStart: (set: number | null) => void
  onResume: () => void
  onDiscard: () => void
}

export function ExamHome({
  exam,
  active,
  hasOtherAttempt,
  completed,
  busy,
  starting,
  onStart,
  onResume,
  onDiscard,
}: Props) {
  const [showSets, setShowSets] = useState(false)
  const setsTitle = useRef<HTMLHeadingElement>(null)
  const allComplete = exam.sets.every((set) => completed.includes(set))
  const attemptInProgress = active !== null || hasOtherAttempt

  useEffect(() => {
    if (showSets) setsTitle.current?.focus()
  }, [showSets])

  return (
    <div className="space-y-7 sm:space-y-9">
      <section className="hero-surface grid gap-8 rounded-[1.7rem] border border-hero-border p-6 sm:p-9 lg:grid-cols-[1.18fr_0.82fr] lg:items-center lg:gap-12 lg:p-11">
        <div>
          <Badge
            variant="outline"
            className="rounded-full border-hero-badge-border bg-hero-badge px-3 py-1 text-xs font-semibold text-primary"
          >
            {exam.title}
          </Badge>
          <h1
            tabIndex={-1}
            data-view-heading
            className="mt-4 text-[clamp(2.65rem,6vw,4.8rem)] leading-[1.02] font-bold tracking-[-0.055em] text-hero-heading"
          >
            Prepárate para el{' '}
            <span className="whitespace-nowrap text-primary">{exam.id.toUpperCase()}</span>
          </h1>
          <p className="mt-4 max-w-lg text-base leading-relaxed text-hero-copy sm:text-lg">
            Practica con explicaciones basadas en fuentes oficiales o pon a prueba tu preparación en
            un simulacro cronometrado.
          </p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-hero-copy">
            <span className="inline-flex items-center gap-2">
              <BookOpen className="size-4 text-primary" aria-hidden="true" />{' '}
              {exam.questionsPerAttempt * (exam.sets.length + (exam.separatePractice ? 1 : 0))}{' '}
              preguntas
            </span>
            <span className="inline-flex items-center gap-2">
              <Layers3 className="size-4 text-primary" aria-hidden="true" /> {exam.domains.length}{' '}
              dominios
            </span>
          </div>
        </div>
        <div className="blueprint rounded-2xl p-5 text-white shadow-lg shadow-[#253f7d26] sm:p-6">
          <h2 className="text-base font-bold">Dominios del examen</h2>
          {exam.domains.some(({ minPercent }) => minPercent === undefined) && (
            <p className="mt-1 text-xs text-[#e0eaff]">
              Preguntas por simulacro · reparto de Examply
            </p>
          )}
          <ul className="mt-3.5 space-y-2">
            {exam.domains.map((domain, index) => {
              const Icon = domainIcons[index] ?? BookOpen
              return (
                <li
                  key={domain.id}
                  className="flex items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-2.5 sm:px-3"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-white/15 bg-white/10 text-[#d8e4ff]">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1 text-sm leading-tight font-medium">
                    {domain.label}
                  </span>
                  <span className="shrink-0 text-xs font-semibold text-[#e0eaff] tabular-nums">
                    {domain.minPercent === undefined
                      ? domain.quota
                      : `${domain.minPercent}–${domain.maxPercent} %`}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {active && (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-info-border bg-accent px-5 py-4 sm:px-6">
          <div>
            <h2 className="font-bold text-accent-foreground">
              {active.set === null ? 'Práctica en curso' : `Simulacro ${active.set} en curso`}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Pregunta {active.index + 1} de {active.questions.length}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={onDiscard} disabled={busy}>
              Descartar
            </Button>
            <Button onClick={onResume} disabled={busy}>
              <Play aria-hidden="true" /> Retomar intento
            </Button>
          </div>
        </section>
      )}

      <section aria-labelledby="study-modes">
        <h2 id="study-modes" className="text-2xl font-bold tracking-tight">
          Elige cómo estudiar
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          <article className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-accent text-primary">
                <BookOpen className="size-5" aria-hidden="true" />
              </span>
              <Badge variant="outline" className="px-2.5 py-0.5 text-muted-foreground">
                Sin límite de tiempo
              </Badge>
            </div>
            <h3 className="mt-3 text-2xl font-bold tracking-tight">Práctica</h3>
            <p className="mt-1.5 flex-1 text-sm leading-6 text-muted-foreground">
              Responde {exam.questionsPerAttempt} preguntas a tu ritmo.{' '}
              {exam.separatePractice
                ? 'Este banco es independiente de los simulacros.'
                : 'Al confirmar, puedes aprender de tu respuesta antes de avanzar.'}
            </p>
            <Button
              className="mt-5 w-fit"
              size="lg"
              onClick={() => onStart(null)}
              disabled={busy || starting || attemptInProgress}
            >
              Empezar práctica <ArrowRight aria-hidden="true" />
            </Button>
          </article>
          <article className="flex flex-col rounded-2xl border bg-card p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="grid size-11 place-items-center rounded-xl bg-accent text-primary">
                <Timer className="size-5" aria-hidden="true" />
              </span>
              <Badge variant="outline" className="px-2.5 py-0.5 text-muted-foreground">
                <Clock3 aria-hidden="true" /> {exam.durationMinutes} minutos
              </Badge>
            </div>
            <h3 className="mt-3 text-2xl font-bold tracking-tight">Simulacro</h3>
            <p className="mt-1.5 flex-1 text-sm leading-6 text-muted-foreground">
              Elige uno de los {exam.sets.length} simulacros de {exam.questionsPerAttempt}{' '}
              preguntas. Consulta la corrección al terminar.
            </p>
            <Button
              className="mt-5 w-fit"
              size="lg"
              variant="outline"
              onClick={() => setShowSets(!showSets)}
              aria-expanded={showSets}
              aria-controls="mock-sets"
            >
              Elegir simulacro <ArrowDown aria-hidden="true" />
            </Button>
          </article>
        </div>
      </section>

      <section
        id="mock-sets"
        hidden={!showSets}
        aria-labelledby="mock-sets-title"
        className="rounded-2xl border bg-card p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            id="mock-sets-title"
            tabIndex={-1}
            ref={setsTitle}
            className="text-xl font-bold tracking-tight"
          >
            Simulacros {exam.id.toUpperCase()}
          </h2>
          <span className="text-sm text-muted-foreground">
            {completed.filter((set) => exam.sets.includes(set)).length} de {exam.sets.length}{' '}
            completados
          </span>
        </div>
        {attemptInProgress && (
          <p className="mt-2 text-sm text-muted-foreground">
            Retoma o descarta tu intento en curso para iniciar otro.
          </p>
        )}
        <ul className="mt-4 divide-y">
          {exam.sets.map((set) => {
            const done = completed.includes(set)
            const label = done ? `Repetir simulacro ${set}` : `Iniciar simulacro ${set}`
            return (
              <li
                key={set}
                className="flex min-h-15 flex-wrap items-center justify-between gap-2 py-2.5"
              >
                <span className="flex items-center gap-2 font-semibold">Simulacro {set}</span>
                {done && !allComplete ? (
                  <Badge variant="secondary">
                    <Check aria-hidden="true" /> Completado
                  </Badge>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => onStart(set)}
                    disabled={busy || starting || attemptInProgress}
                  >
                    {label}
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
