import { useState } from 'react'

export default function DeleteConfirmation({
  deleteItem,
  message,
  label = 'Eliminar',
}: {
  deleteItem: () => void
  message: string | JSX.Element
  label?: string
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <>
      <button
        type="button"
        aria-label={label}
        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-muted-foreground outline-none transition-colors hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
        onClick={() => setConfirmDelete(true)}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-4 w-4"
          viewBox="0 0 20 20"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            fillRule="evenodd"
            d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
            clipRule="evenodd"
          />
        </svg>
      </button>
      {confirmDelete && (
        <div className="fixed inset-0 z-[999] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-confirm-title"
            className="w-full max-w-[500px] rounded-[12px] border border-border bg-card p-5 text-foreground"
          >
            <h3 id="delete-confirm-title" className="mb-2 text-center text-xl font-semibold text-foreground">
              ¿Estás seguro?
            </h3>
            <div className="text-center text-sm text-muted-foreground">{message}</div>
            <div className="flex justify-center gap-3 pt-5">
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-destructive px-6 text-sm font-medium text-destructive-foreground transition-colors hover:bg-destructive/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  deleteItem()
                  setConfirmDelete(false)
                }}
              >
                Sí, elimina
              </button>
              <button
                type="button"
                className="inline-flex min-h-[44px] items-center justify-center rounded-md border border-border px-6 text-sm font-medium text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => setConfirmDelete(false)}
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
