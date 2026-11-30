import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Button } from './ui/button'

type Props = {
  title: string
  children: ReactNode
  confirmLabel: string
  onCancel: () => void
  onConfirm: () => void
}

export function ConfirmDialog({ title, children, confirmLabel, onCancel, onConfirm }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const headingId = useId()
  const descriptionId = useId()

  useEffect(() => {
    const dialog = ref.current
    const trigger = document.activeElement
    dialog?.showModal()
    return () => {
      dialog?.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className="confirmation fixed inset-0 m-auto w-[min(30rem,calc(100%-2rem))] rounded-2xl border bg-card p-0 text-foreground shadow-xl"
      aria-labelledby={headingId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault()
        onCancel()
      }}
    >
      <form
        method="dialog"
        className="p-6 sm:p-8"
        onSubmit={(event) => {
          event.preventDefault()
          onConfirm()
        }}
      >
        <h2 id={headingId} className="text-xl font-bold tracking-tight">
          {title}
        </h2>
        <p id={descriptionId} className="mt-3 text-sm leading-6 text-muted-foreground">
          {children}
        </p>
        <div className="mt-7 flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" onClick={onCancel} autoFocus>
            Cancelar
          </Button>
          <Button type="submit">{confirmLabel}</Button>
        </div>
      </form>
    </dialog>
  )
}
