'use client'

import {
  cloneElement,
  isValidElement,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react'
import { Trash2, X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const focus =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'

type DeleteConfirmationProps = {
  deleteItem: () => void | Promise<void | boolean>
  message: string | ReactNode
  label?: string
  className?: string
  title?: string
  itemCategory?: string
  itemName?: string
  confirmLabel?: string
  trigger?: ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
  onCloseAutoFocus?: (event: Event) => void
  icon?: ReactNode
  cancelLabel?: string
  pendingLabel?: string
  confirmHidden?: boolean
}

export default function DeleteConfirmation({
  deleteItem,
  message,
  label,
  className,
  title,
  itemCategory,
  itemName,
  confirmLabel,
  trigger,
  open: openProp,
  onOpenChange,
  onCloseAutoFocus,
  icon,
  cancelLabel = 'Cancelar',
  pendingLabel = 'Eliminando…',
  confirmHidden = false,
}: DeleteConfirmationProps) {
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const pendingRef = useRef(false)
  const isControlled = openProp !== undefined
  const open = isControlled ? openProp : uncontrolledOpen

  const setOpen = (next: boolean) => {
    if (pendingRef.current) return
    if (!isControlled) setUncontrolledOpen(next)
    onOpenChange?.(next)
  }

  const handleConfirm = async () => {
    if (pendingRef.current || confirmHidden) return
    pendingRef.current = true
    setPending(true)
    try {
      const result = await deleteItem()
      if (result === false) return
      if (!isControlled) setUncontrolledOpen(false)
      onOpenChange?.(false)
    } finally {
      pendingRef.current = false
      setPending(false)
    }
  }

  const defaultTrigger = (
    <button
      type="button"
      aria-label={label}
      className={
        className ??
        `inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-destructive-foreground hover:text-destructive ${focus}`
      }
    >
      <Trash2 size={16} aria-hidden="true" />
    </button>
  )

  const triggerNode = trigger
    ? isValidElement(trigger)
      ? cloneElement(trigger as ReactElement<{ className?: string }>, {
          className: cn(
            (trigger.props as { className?: string }).className,
            className,
          ),
        })
      : trigger
    : label
      ? defaultTrigger
      : null

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {triggerNode ? <DialogTrigger asChild>{triggerNode}</DialogTrigger> : null}
      <DialogContent
        className={cn(
          'grid w-[calc(100%-40px)] max-w-[460px] grid-cols-[minmax(0,1fr)] gap-0 overflow-y-auto rounded-[12px] border border-[#39343b] bg-[#191919] px-4 py-[18px] shadow-none sm:p-[22px]',
          'max-h-[calc(100dvh-40px-env(safe-area-inset-top)-env(safe-area-inset-bottom))]',
          '[&>button:last-child]:hidden',
        )}
        onCloseAutoFocus={onCloseAutoFocus}
        onEscapeKeyDown={(event) => {
          if (pending) event.preventDefault()
        }}
        onPointerDownOutside={(event) => {
          if (pending) event.preventDefault()
        }}
        onInteractOutside={(event) => {
          if (pending) event.preventDefault()
        }}
      >
        <div className="mb-4 flex items-center gap-[10px]">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[9px] bg-[#382426] text-[#ffa6ab]">
            {icon ?? <Trash2 size={16} aria-hidden="true" />}
          </div>
          <DialogTitle className="min-w-0 flex-1 text-[19px] font-bold leading-[27px] text-[#f5f2f6] sm:text-[22px] sm:leading-[31px]">
            {title ?? '¿Estás seguro?'}
          </DialogTitle>
          <button
            type="button"
            aria-label="Cerrar"
            disabled={pending}
            onClick={() => setOpen(false)}
            className={`relative inline-flex h-11 w-11 shrink-0 items-center justify-center text-[#b7b0bc] disabled:opacity-60 ${focus}`}
          >
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#262427]">
              <X size={18} aria-hidden="true" />
            </span>
          </button>
        </div>

        {itemCategory || itemName ? (
          <div className="flex flex-col gap-[3px] rounded-[8px] border border-[#392f3b] bg-[#242124] px-3 py-[9px]">
            {itemCategory ? (
              <p className="text-[10px] font-semibold uppercase leading-[14px] text-[#ffa6ab]">
                {itemCategory}
              </p>
            ) : null}
            {itemName ? (
              <p className="break-words text-[15px] font-semibold leading-[21px] text-[#f5f2f6] [overflow-wrap:anywhere]">
                {itemName}
              </p>
            ) : null}
          </div>
        ) : null}

        {typeof message === 'string' ? (
          <DialogDescription
            className={cn(
              'min-w-0 break-words text-[14px] leading-[20px] text-[#b7b0bc] [overflow-wrap:anywhere]',
              itemCategory || itemName ? 'mt-2.5' : 'mt-0',
            )}
          >
            {message}
          </DialogDescription>
        ) : (
          <DialogDescription asChild>
            <div
              className={cn(
                'min-w-0 break-words text-[14px] leading-[20px] text-[#b7b0bc] [overflow-wrap:anywhere]',
                itemCategory || itemName ? 'mt-2.5' : 'mt-0',
              )}
            >
              {message}
            </div>
          </DialogDescription>
        )}

        <div className="mt-4 flex flex-nowrap justify-end gap-2 max-[320px]:flex-wrap">
          <button
            type="button"
            disabled={pending}
            className={`inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[#392f3b] bg-[#262427] px-[13px] text-[13px] font-semibold leading-[18px] text-[#f5f2f6] transition-colors hover:bg-[#2e2c2f] disabled:opacity-60 ${focus}`}
            onClick={() => setOpen(false)}
          >
            {cancelLabel}
          </button>
          {!confirmHidden ? (
            <button
              type="button"
              disabled={pending}
              className={`inline-flex min-h-[44px] items-center justify-center rounded-[8px] border border-[#da6072] bg-[#b92f43] px-[13px] text-[13px] font-semibold leading-[18px] text-white transition-colors hover:bg-[#a5283b] disabled:opacity-60 ${focus}`}
              onClick={() => void handleConfirm()}
            >
              {pending ? pendingLabel : (confirmLabel ?? 'Sí, elimina')}
            </button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  )
}
