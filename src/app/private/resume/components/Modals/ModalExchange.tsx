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
  'min-h-[46px] w-full rounded-[8px] border border-input bg-[#242424] px-3 text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring'
const selectClass =
  'native-select h-[46px] w-full min-w-0 max-w-full rounded-[8px] border border-input bg-[#242424] px-3 pr-10 leading-normal text-[#f5f2f6] outline-none focus-visible:ring-2 focus-visible:ring-ring'

const dialogContentClass =
  'grid-cols-[minmax(0,1fr)] gap-3 rounded-[12px] border border-[#39343b] bg-[#191919] p-[20px] [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:h-11 [&>button:last-child]:w-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center [&>button:last-child]:rounded-md [&>button:last-child]:text-[#f5f2f6] [&>button:last-child]:opacity-100'

export default function ModalExchange(props: any) {
  const { accounts, setAccounts } = props
  const [open, setOpen] = useState(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <button
        type="button"
        className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[8px] bg-[#242424] px-3 text-[13px] font-medium text-[#f5f2f6] transition-colors hover:bg-[#2e2e2e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        disabled={accounts.length < 1}
        onClick={() => setOpen(true)}
      >
        <SendToBack className="h-4 w-4 text-[#dcac0a]" aria-hidden="true" />
        <span>Intercambio</span>
      </button>
      <DialogContent className={dialogContentClass}>
        <DialogHeader>
          <DialogTitle className="pr-10 text-left text-[20px] font-semibold text-[#f5f2f6]">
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
            <label htmlFor="fromAccount" className="mb-1 block text-[13px] font-medium text-[#b7b0bc]">
              Cuenta origen
            </label>
            <select id="fromAccount" name="fromAccount" className={selectClass}>
              {accounts.map((account: any) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="toAccount" className="mb-1 block text-[13px] font-medium text-[#b7b0bc]">
              Cuenta destino
            </label>
            <select id="toAccount" name="toAccount" className={selectClass}>
              {accounts.map((account: any) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="amount" className="mb-1 block text-[13px] font-medium text-[#b7b0bc]">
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
              className="inline-flex min-h-[44px] items-center justify-center rounded-[8px] bg-[#dcac0a] px-4 text-[14px] font-semibold text-[#191919] transition-colors hover:bg-[#e6b820]"
            >
              Intercambiar
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
