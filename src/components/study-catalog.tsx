import { ArrowRight, BookOpen, Building2, ChevronRight, Cloud, Network } from 'lucide-react'
import type { MouseEventHandler } from 'react'
import { studyCatalog, type CatalogEntry } from '../content/study-catalog'
import { Button } from './ui/button'

const areaIcons = { cloud: Cloud, network: Network }

type NavigationProps = {
  hrefFor: (path: string) => string
  onNavigate: MouseEventHandler<HTMLAnchorElement>
}

export function StudyBreadcrumbs({
  trail,
  hrefFor,
  onNavigate,
}: NavigationProps & { trail: CatalogEntry[] }) {
  const steps = [{ label: 'Catálogo', path: '' }]
  for (const entry of trail) {
    const parent = steps[steps.length - 1].path
    steps.push({ label: entry.label, path: parent ? `${parent}/${entry.id}` : entry.id })
  }

  return (
    <nav aria-label="Ruta de estudio" className="mb-5 text-sm sm:mb-6">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {steps.map(({ label, path }, index) => (
          <li key={path} className="flex items-center gap-2">
            {index > 0 && (
              <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden="true" />
            )}
            <a
              href={hrefFor(path)}
              onClick={onNavigate}
              aria-current={index === steps.length - 1 ? 'page' : undefined}
              className="rounded px-0.5 py-1 text-muted-foreground underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-ring aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
            >
              {label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  )
}

export function StudyCatalog({
  current,
  path,
  title,
  missing,
  hrefFor,
  onNavigate,
}: NavigationProps & {
  current: Exclude<CatalogEntry, { kind: 'exam' }> | undefined
  path: string
  title: string
  missing: boolean
}) {
  const entries = current?.children ?? studyCatalog
  const introduction = missing
    ? 'No encontramos esta sección del catálogo.'
    : current?.kind === 'provider'
      ? 'Elige el examen que quieres preparar.'
      : current
        ? current.description
        : 'Encuentra tu examen de certificación y prepáralo con prácticas y simulacros.'

  return (
    <div className="space-y-6">
      <section className="hero-surface rounded-[1.7rem] border border-hero-border p-6 sm:p-9 lg:p-11">
        <h1
          tabIndex={-1}
          data-view-heading
          className="text-[clamp(2rem,6vw,4.35rem)] leading-[1.08] font-bold tracking-[-0.055em] text-hero-heading"
        >
          {title}
        </h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-hero-copy sm:text-lg">
          {introduction}
        </p>
        {missing && (
          <Button asChild className="mt-5">
            <a href={hrefFor('')} onClick={onNavigate}>
              Volver al catálogo
            </a>
          </Button>
        )}
      </section>

      {!missing &&
        (entries.length ? (
          <ul className="grid gap-4 sm:grid-cols-2">
            {entries.map((entry) => {
              const Icon =
                entry.kind === 'area'
                  ? areaIcons[entry.icon]
                  : entry.kind === 'provider'
                    ? Building2
                    : BookOpen
              return (
                <li key={entry.id}>
                  <a
                    href={hrefFor(path ? `${path}/${entry.id}` : entry.id)}
                    onClick={onNavigate}
                    className="group flex h-full items-start gap-4 rounded-2xl border bg-card p-5 shadow-sm transition-colors hover:border-info-border hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:p-6"
                  >
                    <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-primary">
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-xl font-bold tracking-tight group-hover:underline">
                        {entry.label}
                      </span>
                      <span className="mt-1 block text-sm leading-6 text-muted-foreground">
                        {entry.description}
                      </span>
                    </span>
                    <ArrowRight className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                  </a>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="rounded-2xl border bg-card p-5 text-muted-foreground sm:p-6">
            Todavía no hay exámenes disponibles en {current?.label}
          </p>
        ))}
    </div>
  )
}
