import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { SendToBack } from 'lucide-react'
import { useState } from 'react'
import { handleExchangeHelper } from '../../helpers/newExchange'

const fieldClass =
  'h-12 w-full rounded-md border border-input bg-transparent px-3 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring'

export default function ModalExchange(props: any) {
  const { accounts, setAccounts } = props
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        className={`flex min-h-[44px] items-center justify-center gap-1 p-4 text-foreground transition-colors hover:bg-accent ${accounts.length < 1 ? 'cursor-not-allowed opacity-50' : ''}`}
        disabled={accounts.length < 1}
        onClick={() => setOpen(true)}
      >
        <SendToBack className="h-4 w-4 text-brand-bright" />
        <span className="text-sm">Intercambio</span>
      </button>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold text-foreground">
            Intercambiar dinero
          </DialogTitle>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            const fromAccount = (e.target as any).fromAccount.value
            const toAccount = (e.target as any).toAccount.value
            const amount = parseFloat((e.target as any).amount.value)
            handleExchangeHelper(
              fromAccount,
              toAccount,
              amount,
              setOpen,
              setAccounts
            )
          }}
        >
          <div>
            <label htmlFor="fromAccount" className="mb-1 block text-sm text-muted-foreground">
              Cuenta origen
            </label>
            <select id="fromAccount" name="fromAccount" className="selectField">
              {accounts.map((account: any) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="toAccount" className="mb-1 block text-sm text-muted-foreground">
              Cuenta destino
            </label>
            <select id="toAccount" name="toAccount" className="selectField">
              {accounts.map((account: any) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="amount" className="mb-1 block text-sm text-muted-foreground">
              Monto
            </label>
            <input
              type="number"
              id="amount"
              name="amount"
              className={fieldClass}
              required
            />
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
            >
              Intercambiar
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
