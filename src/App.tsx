import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, Cloud, Database, TriangleAlert } from 'lucide-react'
import { AttemptView } from './components/attempt-view'
import { ConfirmDialog } from './components/confirm-dialog'
import { Home } from './components/home'
import { ResultView } from './components/result-view'
import { ThemeToggle } from './components/theme-toggle'
import { Button } from './components/ui/button'
import { exam } from './content/az-900/config'
import {
  applyAction,
  createAttempt,
  finishAttempt,
  isExpired,
  questionStatus,
  type AttemptAction,
  type AttemptResult,
} from './exam/engine'
import type { FinishReason } from './exam/types'
import { useBrowserProgress } from './exam/use-browser-progress'

type View = 'home' | 'attempt' | 'result'
type Screen = Exclude<View, 'attempt'> | { attemptId: string }
type Confirmation = { action: 'discard' | 'finish'; attemptId: string }

export function App() {
  const { progress, notice, busy, claim, release, save, getProgress } = useBrowserProgress()
  const [screen, setScreen] = useState<Screen>('home')
  const [result, setResult] = useState<AttemptResult | null>(null)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [starting, setStarting] = useState(false)
  const [contentError, setContentError] = useState(false)
  const lastView = useRef<View>('home')
  const active = progress.active
  const openAttemptId = active?.id
  const deadline = active?.deadline
  const view: View =
    typeof screen === 'string' ? screen : screen.attemptId === openAttemptId ? 'attempt' : 'home'

  const finish = useCallback(
    (reason: FinishReason) => {
      const { next, result: graded } = finishAttempt(getProgress(), reason)
      if (!graded) return
      save(next)
      release()
      setResult(graded)
      setConfirmation(null)
      setScreen('result')
    },
    [getProgress, release, save],
  )

  useEffect(() => {
    if (deadline == null || !openAttemptId) return
    let timer: number | undefined
    let stopped = false

    async function checkDeadline() {
      window.clearTimeout(timer)
      if (stopped || deadline == null) return
      const remaining = deadline - Date.now()
      if (remaining > 0) {
        timer = window.setTimeout(checkDeadline, Math.min(remaining, 1000))
        return
      }
      const acquired = await claim()
      if (stopped) return
      const current = getProgress().active
      if (acquired && current && current.id === openAttemptId && isExpired(current, Date.now()))
        finish('expired')
      else if (acquired) release()
    }

    void checkDeadline()
    document.addEventListener('visibilitychange', checkDeadline)
    window.addEventListener('pageshow', checkDeadline)
    window.addEventListener('focus', checkDeadline)
    return () => {
      stopped = true
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', checkDeadline)
      window.removeEventListener('pageshow', checkDeadline)
      window.removeEventListener('focus', checkDeadline)
    }
  }, [claim, deadline, finish, getProgress, openAttemptId, release])

  useEffect(() => {
    const title =
      view === 'home'
        ? 'Prepárate para el AZ-900'
        : view === 'result'
          ? 'Resultado del intento'
          : active?.set === null
            ? 'Modo práctica'
            : `Simulacro ${active?.set}`
    document.title = `${title} · Examply`
    if (lastView.current !== view)
      document.querySelector<HTMLElement>('[data-view-heading]')?.focus()
    lastView.current = view
  }, [active?.set, view])

  async function start(set: number | null) {
    setStarting(true)
    setContentError(false)
    try {
      const { questionBank } = await import('./content/az-900/bank')
      if (!(await claim())) return
      const current = getProgress()
      if (current.active) {
        openCurrent(current.active.id)
        return
      }
      const completed = current.completed[exam.id] ?? []
      if (
        set !== null &&
        completed.includes(set) &&
        !exam.sets.every((item) => completed.includes(item))
      ) {
        release()
        return
      }
      const attempt = createAttempt(exam, questionBank, set, Date.now(), window.crypto.randomUUID())
      save({ ...current, active: attempt })
      setScreen({ attemptId: attempt.id })
    } catch {
      setContentError(true)
      release()
    } finally {
      setStarting(false)
    }
  }

  function openCurrent(id: string) {
    const current = getProgress().active
    if (!current || current.id !== id) {
      release()
      return
    }
    if (isExpired(current, Date.now())) finish('expired')
    else setScreen({ attemptId: current.id })
  }

  async function resume() {
    if (!(await claim())) return
    const current = getProgress().active
    if (current) openCurrent(current.id)
    else release()
  }

  async function perform(action: AttemptAction) {
    if (!(await claim())) return
    const current = getProgress()
    if (current.active?.id !== active?.id || !current.active) {
      release()
      return
    }
    const now = Date.now()
    if (isExpired(current.active, now)) {
      finish('expired')
      return
    }
    const next = applyAction(current.active, action, now)
    if (next !== current.active) save({ ...current, active: next })
  }

  async function acceptConfirmation() {
    const requested = confirmation
    setConfirmation(null)
    if (!requested || !(await claim())) return
    const current = getProgress()
    if (!current.active || current.active.id !== requested.attemptId) {
      release()
      return
    }
    if (isExpired(current.active, Date.now())) {
      finish('expired')
    } else if (requested.action === 'discard') {
      save({ ...current, active: null })
      release()
    } else {
      finish('submitted')
    }
  }

  function home() {
    release()
    setScreen('home')
    setResult(null)
    setConfirmation(null)
  }

  const omitted =
    active?.questions.filter((_, index) => questionStatus(active, index) !== 'answered').length ?? 0

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-20 focus:rounded-lg focus:bg-card focus:p-3"
        href="#content"
      >
        Saltar al contenido
      </a>
      <header className="border-b bg-card">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2.5 text-xl font-bold tracking-[-0.035em]">
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <Cloud className="size-4.5" aria-hidden="true" />
            </span>
            <span>Examply</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-3">
            {view !== 'home' ? (
              <Button variant="ghost" className="text-muted-foreground" onClick={home}>
                <ArrowLeft aria-hidden="true" /> Inicio
              </Button>
            ) : (
              <span className="hidden items-center gap-1.5 text-sm text-muted-foreground sm:inline-flex">
                <Database className="size-3.5" aria-hidden="true" /> Progreso en este navegador
              </span>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main
        id="content"
        tabIndex={-1}
        className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-6 sm:py-8"
      >
        {(notice || busy) && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2 rounded-xl border border-pending-border bg-pending-surface p-3 text-sm text-pending"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>
              {notice === 'unavailable'
                ? 'El navegador no puede guardar el progreso. Mantén esta pestaña abierta para continuar.'
                : notice === 'recovered'
                  ? 'No se pudo recuperar el progreso guardado. Puedes comenzar un intento nuevo.'
                  : 'Examply está activo en otra pestaña. Ciérrala o vuelve allí al inicio antes de continuar aquí.'}
            </p>
          </div>
        )}
        {contentError && (
          <p
            role="alert"
            className="mb-4 rounded-xl border bg-incorrect-surface p-3 text-sm text-destructive"
          >
            No se pudieron cargar las preguntas. Comprueba tu conexión y vuelve a intentarlo.
          </p>
        )}
        {view === 'home' && (
          <Home
            exam={exam}
            active={active}
            completed={progress.completed[exam.id] ?? []}
            busy={busy}
            starting={starting}
            onStart={start}
            onResume={resume}
            onDiscard={() => active && setConfirmation({ action: 'discard', attemptId: active.id })}
          />
        )}
        {view === 'attempt' && active && (
          <AttemptView
            attempt={active}
            onAction={perform}
            onFinish={() => setConfirmation({ action: 'finish', attemptId: active.id })}
          />
        )}
        {view === 'result' && result && <ResultView result={result} onExit={home} />}
      </main>
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 pt-2 pb-5 text-sm text-muted-foreground sm:px-6">
        <span>Examply · {exam.title}</span>
        <a
          href="https://learn.microsoft.com/es-es/credentials/certifications/resources/study-guides/az-900"
          target="_blank"
          rel="noreferrer"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Guía oficial del AZ-900 <span className="sr-only">(abre una pestaña nueva)</span>
        </a>
      </footer>
      {confirmation && active && confirmation.attemptId === active.id && (
        <ConfirmDialog
          title={
            confirmation.action === 'discard'
              ? '¿Descartar el intento?'
              : active.set === null
                ? '¿Finalizar la práctica?'
                : '¿Entregar el simulacro?'
          }
          confirmLabel={
            confirmation.action === 'discard'
              ? 'Descartar intento'
              : active.set === null
                ? 'Finalizar ahora'
                : 'Entregar ahora'
          }
          onCancel={() => setConfirmation(null)}
          onConfirm={acceptConfirmation}
        >
          {confirmation.action === 'discard'
            ? 'Se borrarán las respuestas y marcas de este intento.'
            : omitted > 0
              ? `Quedan ${omitted} ${omitted === 1 ? 'pregunta sin responder' : 'preguntas sin responder'}. Puedes volver al intento o ver tu resultado ahora.`
              : 'Has respondido todas las preguntas. Al finalizar verás el resultado y podrás consultar las explicaciones.'}
        </ConfirmDialog>
      )}
    </div>
  )
}
