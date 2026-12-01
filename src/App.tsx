import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { ArrowLeft, BookOpen, Database, TriangleAlert } from 'lucide-react'
import { AttemptView } from './components/attempt-view'
import { ConfirmDialog } from './components/confirm-dialog'
import { ExamHome } from './components/exam-home'
import { ResultView } from './components/result-view'
import { StudyBreadcrumbs, StudyCatalog } from './components/study-catalog'
import { ThemeToggle } from './components/theme-toggle'
import { Button } from './components/ui/button'
import { findExamPath, resolveStudyPath } from './content/study-catalog'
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

function getStudyPath(search = window.location.search) {
  return new URLSearchParams(search).get('estudio') ?? ''
}

function hrefFor(path: string) {
  return path ? `?estudio=${path}` : window.location.pathname
}

export function App() {
  const { progress, notice, busy, claim, release, save, getProgress } = useBrowserProgress()
  const [path, setPath] = useState(getStudyPath)
  const [screen, setScreen] = useState<Screen>('home')
  const [result, setResult] = useState<AttemptResult | null>(null)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [starting, setStarting] = useState(false)
  const [contentError, setContentError] = useState(false)
  const currentPath = useRef(path)
  const lastPage = useRef(`catalog:${path}`)
  const trail = resolveStudyPath(path)
  const entry = trail?.at(-1)
  const examEntry = entry?.kind === 'exam' ? entry : undefined
  const exam = examEntry?.definition
  const active = progress.active
  const activeExamPath =
    active && active.exam.id !== exam?.id ? findExamPath(active.exam.id) : undefined
  const openAttemptId = active?.id
  const deadline = active?.deadline
  const view: View =
    typeof screen === 'string' ? screen : screen.attemptId === openAttemptId ? 'attempt' : 'home'
  const catalogTitle = examEntry
    ? `Prepárate para el ${examEntry.label}`
    : (entry?.label ?? (trail ? 'Elige un área de estudio' : 'Página no disponible'))
  const pageKey = view === 'home' ? `catalog:${path}` : view
  const pageTitle =
    view === 'home'
      ? catalogTitle
      : view === 'result'
        ? 'Resultado del intento'
        : active?.set === null
          ? 'Modo práctica'
          : `Simulacro ${active?.set}`

  const closeStudy = useCallback(() => {
    release()
    setScreen('home')
    setResult(null)
    setConfirmation(null)
    setContentError(false)
  }, [release])

  const selectPath = useCallback(
    (nextPath: string) => {
      if (currentPath.current === nextPath) return
      currentPath.current = nextPath
      closeStudy()
      setPath(nextPath)
    },
    [closeStudy],
  )

  useEffect(() => {
    const onPopState = () => selectPath(getStudyPath())
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [selectPath])

  function navigate(nextPath: string) {
    if (currentPath.current === nextPath) {
      if (view !== 'home') closeStudy()
      return
    }
    window.history.pushState(null, '', hrefFor(nextPath))
    selectPath(nextPath)
  }

  function onNavigate(event: MouseEvent<HTMLAnchorElement>) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      event.shiftKey
    )
      return
    event.preventDefault()
    navigate(getStudyPath(event.currentTarget.search))
  }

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
    document.title = `${pageTitle} · Examply`
    if (lastPage.current !== pageKey)
      document.querySelector<HTMLElement>('[data-view-heading]')?.focus()
    lastPage.current = pageKey
  }, [pageKey, pageTitle])

  async function claimOnCurrentPage() {
    if (currentPath.current !== path || !(await claim())) return false
    if (currentPath.current === path) return true
    release()
    return false
  }

  async function start(set: number | null) {
    if (!examEntry) return
    const definition = examEntry.definition
    setStarting(true)
    setContentError(false)
    try {
      const questionBank = await examEntry.loadQuestions()
      if (!(await claimOnCurrentPage())) return
      const current = getProgress()
      if (current.active) {
        if (current.active.exam.id === definition.id) openCurrent(current.active.id)
        else release()
        return
      }
      const completed = current.completed[definition.id] ?? []
      if (
        set !== null &&
        completed.includes(set) &&
        !definition.sets.every((item) => completed.includes(item))
      ) {
        release()
        return
      }
      const attempt = createAttempt(
        definition,
        questionBank,
        set,
        Date.now(),
        window.crypto.randomUUID(),
      )
      save({ ...current, active: attempt })
      setScreen({ attemptId: attempt.id })
    } catch {
      if (currentPath.current === path) {
        setContentError(true)
        release()
      }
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
    if (!(await claimOnCurrentPage())) return
    const current = getProgress().active
    if (current && current.exam.id === exam?.id) openCurrent(current.id)
    else release()
  }

  async function perform(action: AttemptAction) {
    if (!(await claimOnCurrentPage())) return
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
    if (!requested || !(await claimOnCurrentPage())) return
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

  function backToExam() {
    const examId = result?.attempt.exam.id ?? active?.exam.id
    const examPath = examId ? findExamPath(examId) : undefined
    if (examPath && examPath !== currentPath.current) navigate(examPath)
    else closeStudy()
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
          <a
            href={hrefFor('')}
            onClick={onNavigate}
            className="flex items-center gap-2.5 rounded-lg text-xl font-bold tracking-[-0.035em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            aria-label="Examply, catálogo"
          >
            <span className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground">
              <BookOpen className="size-4.5" aria-hidden="true" />
            </span>
            <span>Examply</span>
          </a>
          <div className="flex items-center gap-1 sm:gap-3">
            {view === 'attempt' && (
              <Button variant="ghost" className="text-muted-foreground" onClick={backToExam}>
                <ArrowLeft aria-hidden="true" /> Volver al examen
              </Button>
            )}
            {view === 'home' && (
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
        {view === 'home' && trail && trail.length > 0 && (
          <StudyBreadcrumbs trail={trail} hrefFor={hrefFor} onNavigate={onNavigate} />
        )}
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
        {view === 'home' && activeExamPath && active && (
          <p className="mb-5 rounded-xl border border-info-border bg-accent p-3 text-sm text-accent-foreground">
            <a
              href={hrefFor(activeExamPath)}
              onClick={onNavigate}
              className="font-medium underline underline-offset-4"
            >
              Ir al intento en curso de {active.exam.id.toUpperCase()}
            </a>
          </p>
        )}
        {view === 'home' && exam && (
          <ExamHome
            key={exam.id}
            exam={exam}
            active={active?.exam.id === exam.id ? active : null}
            hasOtherAttempt={Boolean(activeExamPath)}
            completed={progress.completed[exam.id] ?? []}
            busy={busy}
            starting={starting}
            onStart={start}
            onResume={resume}
            onDiscard={() => active && setConfirmation({ action: 'discard', attemptId: active.id })}
          />
        )}
        {view === 'home' && !exam && (
          <StudyCatalog
            current={entry?.kind === 'exam' ? undefined : entry}
            path={path}
            title={catalogTitle}
            missing={trail === null}
            hrefFor={hrefFor}
            onNavigate={onNavigate}
          />
        )}
        {view === 'attempt' && active && (
          <AttemptView
            attempt={active}
            onAction={perform}
            onFinish={() => setConfirmation({ action: 'finish', attemptId: active.id })}
          />
        )}
        {view === 'result' && result && <ResultView result={result} onExit={backToExam} />}
      </main>
      <footer className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 pt-2 pb-5 text-sm text-muted-foreground sm:px-6">
        <span>Examply</span>
        {examEntry && (
          <a
            href={examEntry.guideUrl}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Guía oficial del {examEntry.label}{' '}
            <span className="sr-only">(abre una pestaña nueva)</span>
          </a>
        )}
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
