import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

export default function DeleteConfirmation({
  deleteItem,
  message,
  label,
  className,
  title,
  itemCategory,
  itemName,
  confirmLabel,
}: {
  deleteItem: () => void
  message: string | JSX.Element
  label?: string
  className?: string
  title?: string
  itemCategory?: string
  itemName?: string
  confirmLabel?: string
}) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  const handleDeleteConfirmation = () => {
    setConfirmDelete(true)
  }

  const handleConfirmDelete = () => {
    deleteItem()
    setConfirmDelete(false)
  }

  const handleCancelDelete = () => {
    setConfirmDelete(false)
  }

  if (label) {
    const focus = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
    const triggerClass =
      className ??
      `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-destructive-foreground hover:text-destructive ${focus}`
    return (
      <Dialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <DialogTrigger asChild>
          <button type="button" aria-label={label} className={triggerClass}>
            <Trash2 size={16} aria-hidden="true" />
          </button>
        </DialogTrigger>
        <DialogContent
          aria-describedby={undefined}
          className="grid grid-cols-[minmax(0,1fr)] gap-4 rounded-[12px] border border-[#39343b] bg-[#191919] p-[22px] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-[#f5f2f6] [&>button:last-child]:opacity-100"
        >
          <DialogHeader className="space-y-0 text-left">
            <div className="mb-1 flex h-[38px] w-[38px] items-center justify-center rounded-[9px] bg-[#382426] p-[10px] text-[#ffa6ab]">
              <Trash2 size={18} aria-hidden="true" />
            </div>
            <DialogTitle className="pr-10 text-left text-xl font-semibold text-[#f5f2f6]">
              {title ?? '¿Estás seguro?'}
            </DialogTitle>
          </DialogHeader>
          {itemCategory || itemName ? (
            <div className="rounded-[8px] border border-[#392f3b] bg-[#242124] px-3 py-[9px]">
              {itemCategory ? (
                <p className="text-[10px] font-semibold uppercase tracking-wide text-[#ffa6ab]">
                  {itemCategory}
                </p>
              ) : null}
              {itemName ? (
                <p className="break-words text-sm font-medium text-[#f5f2f6] [overflow-wrap:anywhere]">
                  {itemName}
                </p>
              ) : null}
            </div>
          ) : null}
          <div className="min-w-0 break-words text-sm text-[#b7b0bc] [overflow-wrap:anywhere]">
            {message}
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              className={`inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[#392f3b] bg-[#262427] px-4 text-sm font-medium text-[#f5f2f6] transition-colors hover:bg-[#2e2c2f] ${focus}`}
              onClick={handleCancelDelete}
            >
              Cancelar
            </button>
            <button
              type="button"
              className={`inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[#da6072] bg-[#b92f43] px-4 text-sm font-medium text-white transition-colors hover:bg-[#a5283b] ${focus}`}
              onClick={handleConfirmDelete}
            >
              {confirmLabel ?? 'Sí, elimina'}
            </button>
          </div>
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <>
      <button
        className="text-gray-400 hover:text-red-500"
        onClick={() => handleDeleteConfirmation()}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          className="h-4 w-4"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
            clipRule="evenodd"
          />
        </svg>
      </button>
      {confirmDelete && (
          <div className="fixed inset-0 flex items-center justify-center backdrop-blur-sm z-[999]">
            <div className="bg-[#242424] text-white p-5 rounded-md max-w-md w-full md:w-auto border">
              <h3 className="font-medium text-xl text-center text-purple-500 mb-2">
                ¿Estás seguro?
              </h3>
              <div className="text-center">{message}</div>
              <div className="flex pt-5 gap-5 justify-center">
                <button
                  className="bg-red-500 hover:bg-red-700 rounded-xl p-2 px-10 text-sm 2xl:text-md"
                  onClick={handleConfirmDelete}
                >
                  Sí, elimina
                </button>
                <button
                  className="border rounded-xl p-2 hover:bg-slate-500 px-10 text-sm 2xl:text-md"
                  onClick={handleCancelDelete}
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
