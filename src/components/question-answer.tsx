import { AlertTriangle, Check, ChevronDown, X } from 'lucide-react'
import { useId } from 'react'
import { isCorrect } from '../exam/engine'
import { hasCompleteSelection, unfilledOption, type Answer, type Question } from '../exam/types'
import { cn } from '../lib/utils'

export function QuestionAnswer({
  question,
  answer,
  onSelect,
}: {
  question: Question
  answer: Answer
  onSelect: (options: number[]) => void
}) {
  const inputName = useId()
  const noticeId = useId()
  const { interaction, options, correct } = question
  const required = correct.length
  const complete = hasCompleteSelection(question, answer)

  if (interaction) {
    const labels =
      interaction.type === 'match'
        ? interaction.rows
        : options.map((_, index) => `Paso ${index + 1}`)
    return (
      <fieldset className="mt-5 min-w-0" disabled={answer.confirmed}>
        <legend className="text-sm font-medium text-muted-foreground">
          <span className="sr-only">
            {interaction.type === 'match' ? 'Emparejamiento. ' : 'Ordenación. '}
          </span>
          Usa cada opción una sola vez.
        </legend>
        <div className="mt-2.5 grid gap-3">
          {labels.map((label, position) => {
            const id = `${inputName}-${position}`
            const selected = answer.selected[position] ?? unfilledOption
            return (
              <div key={id} className="grid gap-1">
                <label htmlFor={id} className="text-sm font-medium">
                  {label}
                </label>
                <div className="relative flex min-h-11 items-center gap-2 rounded-xl border bg-background px-3 py-2 text-sm has-focus-visible:outline-2 has-focus-visible:outline-primary sm:text-base">
                  <span className="min-w-0 flex-1 wrap-anywhere" aria-hidden="true">
                    {options[selected]?.text ?? 'Selecciona una opción'}
                  </span>
                  <ChevronDown className="size-4 shrink-0" aria-hidden="true" />
                  <select
                    id={id}
                    className="absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-default"
                    value={selected}
                    onChange={(event) => {
                      const value = Number(event.currentTarget.value)
                      onSelect(
                        labels.map((_, index) =>
                          index === position ? value : (answer.selected[index] ?? unfilledOption),
                        ),
                      )
                    }}
                  >
                    <option value={unfilledOption}>Selecciona una opción</option>
                    {options.map(({ text }, index) => (
                      <option
                        key={text}
                        value={index}
                        disabled={selected !== index && answer.selected.includes(index)}
                      >
                        {text}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )
          })}
        </div>
      </fieldset>
    )
  }

  const multiple = required > 1
  const missing = required - answer.selected.length
  const confirmedCorrect = answer.confirmed && isCorrect(question, answer)

  function toggleOption(option: number) {
    if (!multiple) {
      onSelect([option])
      return
    }
    onSelect(
      answer.selected.includes(option)
        ? answer.selected.filter((value) => value !== option)
        : [...answer.selected, option],
    )
  }

  return (
    <fieldset className="mt-5 min-w-0" aria-describedby={multiple ? noticeId : undefined}>
      <legend className="text-sm font-medium text-muted-foreground">
        {multiple ? `Selecciona ${required} opciones.` : 'Selecciona una opción.'}
      </legend>
      {multiple && (
        <p
          id={noticeId}
          role="status"
          className={cn(
            'mt-2 flex w-fit items-center gap-2 rounded-lg px-2.5 py-1 text-sm font-medium',
            complete ? 'text-muted-foreground' : 'bg-pending-surface text-pending',
          )}
        >
          {!complete && <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />}
          {complete
            ? `${required} de ${required} seleccionadas`
            : missing === 1
              ? 'Te falta seleccionar 1 opción.'
              : `Te faltan por seleccionar ${missing} opciones.`}
        </p>
      )}
      <div className="mt-2.5 grid gap-2">
        {options.map((option, optionIndex) => {
          const id = `${inputName}-${optionIndex}`
          const selected = answer.selected.includes(optionIndex)
          const solution = correct.includes(optionIndex)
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
                type={multiple ? 'checkbox' : 'radio'}
                checked={selected}
                disabled={answer.confirmed || (multiple && complete && !selected)}
                onChange={() => toggleOption(optionIndex)}
              />
              <span className="min-w-0 flex-1 text-sm sm:text-base">{option.text}</span>
              {answer.confirmed && !confirmedCorrect && solution && (
                <Check className="size-4 shrink-0 text-success" aria-label="Opción correcta" />
              )}
              {answer.confirmed && selected && !solution && (
                <X className="size-4 shrink-0 text-destructive" aria-label="Opción incorrecta" />
              )}
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
