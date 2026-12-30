'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Calendar, Plus } from 'lucide-react'
import { toast } from 'sonner'
import PageHeader from '@/app/components/PrivateLayout/PageHeader'
import useAccounts from '@/app/private/accounts/hooks/useAccounts'
import useCategories, { type Category } from '@/app/private/resume/hooks/useCategories'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import type { FixedExpenseRow, FixedExpenseRunRow } from '@/lib/fixed-expenses/types'
import ExpenseList from './components/ExpenseList'
import useFixedExpenses from './hooks/useFixedExpenses'
import Loading from './loading'
import {
  formatMonthYearBogota,
  monthSummary,
} from './lib/status'
import ConfirmPaymentModal from './modal/ConfirmPaymentModal'
import FixedExpenseFormModal from './modal/FixedExpenseFormModal'

export default function FixedExpensesPage() {
  const { expenses, runs, loading, refresh } = useFixedExpenses()
  const { data: accounts } = useAccounts()
  const { categories } = useCategories()
  const [currency, setCurrency] = useState('COP')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<FixedExpenseRow | null>(null)
  const [confirmTarget, setConfirmTarget] = useState<{
    expense: FixedExpenseRow
    run: FixedExpenseRunRow | null
  } | null>(null)

  useEffect(() => {
    const readCurrency = () => {
      try {
        setCurrency(window.localStorage.getItem('userCurrency') || 'COP')
      } catch {
        setCurrency('COP')
      }
    }
    readCurrency()
    window.addEventListener('currency-changed', readCurrency)
    return () => window.removeEventListener('currency-changed', readCurrency)
  }, [])

  const summary = useMemo(() => monthSummary(expenses, runs), [expenses, runs])

  const categoryName = useCallback(
    (id: number | null) => {
      if (id == null) return 'Sin categoría'
      const found = (categories as Category[]).find((item) => Number(item.id) === id)
      return found?.name ?? 'Sin categoría'
    },
    [categories],
  )

  const accountName = useCallback(
    (id: number | null) => {
      if (id == null) return 'cuenta'
      return accounts.find((item) => Number(item.id) === id)?.name ?? 'cuenta'
    },
    [accounts],
  )

  const formatAmount = useCallback(
    (value: number) => {
      void currency
      return formatCurrency(value)
    },
    [currency],
  )

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const handleTogglePause = async (expense: FixedExpenseRow) => {
    const nextStatus = expense.status === 'paused' ? 'active' : 'paused'
    try {
      const response = await fetch(`/api/fixed-expenses/${expense.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      })
      const body = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(body?.error || 'No se pudo actualizar el estado')
        return
      }
      toast.success(nextStatus === 'paused' ? 'Gasto pausado' : 'Gasto reactivado')
      await refresh()
    } catch {
      toast.error('Error al actualizar el gasto fijo')
    }
  }

  const handleDelete = async (expense: FixedExpenseRow) => {
    try {
      const response = await fetch(`/api/fixed-expenses/${expense.id}`, {
        method: 'DELETE',
      })
      const body = await response.json().catch(() => null)
      if (!response.ok) {
        toast.error(body?.error || 'No se pudo eliminar')
        return false
      }
      toast.success('Gasto fijo eliminado')
      await refresh()
    } catch {
      toast.error('Error al eliminar el gasto fijo')
      return false
    }
  }

  const handleRetry = async (expense: FixedExpenseRow, run: FixedExpenseRunRow | null) => {
    try {
      if (run?.status === 'pending') {
        const response = await fetch(`/api/fixed-expenses/runs/${run.id}/confirm`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: Number(run.expected_amount ?? expense.amount),
          }),
        })
        const body = await response.json().catch(() => null)
        if (response.status === 409) {
          toast.error('La ventana de gracia ya expiró para este cobro')
          await refresh()
          return
        }
        if (!response.ok) {
          toast.error(body?.error || 'No se pudo reintentar el cobro')
          await refresh()
          return
        }
        toast.success('Cobro reintentado')
        await refresh()
        return
      }

      const response = await fetch('/api/fixed-expenses/process', { method: 'POST' })
      if (!response.ok) {
        const body = await response.json().catch(() => null)
        toast.error(body?.error || 'No se pudo procesar el cobro')
        return
      }
      toast.success('Proceso de cobros actualizado')
      await refresh()
    } catch {
      toast.error('Error al reintentar el cobro')
    }
  }

  const handleSkip = async (run: FixedExpenseRunRow) => {
    try {
      const response = await fetch(`/api/fixed-expenses/runs/${run.id}/skip`, {
        method: 'POST',
      })
      const body = await response.json().catch(() => null)
      if (response.status === 409) {
        toast.error('La ventana de gracia ya expiró para este cobro')
        await refresh()
        return
      }
      if (!response.ok) {
        toast.error(body?.error || 'No se pudo omitir el cobro')
        return
      }
      toast.success('Cobro omitido')
      await refresh()
    } catch {
      toast.error('Error al omitir el cobro')
    }
  }

  const newExpenseCta = (
    <button
      type="button"
      onClick={openCreate}
      className="inline-flex min-h-[38px] items-center gap-2 rounded-[8px] bg-[#dcac0a] px-3 text-[12px] font-semibold text-[#171309] outline-none transition-colors hover:bg-[#e5b81a] focus-visible:ring-2 focus-visible:ring-ring max-lg:min-h-[44px]"
    >
      <Plus size={16} aria-hidden="true" />
      Nuevo gasto fijo
    </button>
  )

  if (loading) {
    return <Loading />
  }

  return (
    <section className="flex flex-col gap-[18px] lg:gap-6">
      <PageHeader
        title="Gastos fijos"
        subtitle="Organiza tus pagos recurrentes y anticipa lo que queda por pagar."
        action={newExpenseCta}
      />

      <div className="flex flex-wrap items-center gap-2">
        <h2 className="text-[19px] font-semibold text-[#d9b2ff]">Resumen del mes</h2>
        <span className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#242424] px-[9px] py-[5px] text-[12px] font-medium text-[#f5f2f6]">
          <Calendar size={14} color="#eac359" aria-hidden="true" />
          {formatMonthYearBogota()}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 lg:grid-cols-3 lg:gap-4">
        <div className="rounded-[12px] border border-[#2d2a2e] bg-[#191919] p-[14px] lg:p-4">
          <p className="text-[13px] font-medium text-[#b7b0bc]">Total mensual</p>
          <p className="mt-1 text-[28px] font-bold tabular-nums text-[#dcac0a] lg:text-[30px]">
            {formatAmount(summary.totalMonthly)}
          </p>
          <p className="mt-0.5 text-[12px] font-medium text-[#a9a4ae]">{currency}</p>
        </div>
        <div className="grid grid-cols-2 gap-2 lg:contents">
          <div className="rounded-[12px] border border-[#2d2a2e] bg-[#191919] p-3 lg:p-4">
            <p className="text-[13px] font-medium text-[#b7b0bc]">Pagado</p>
            <p className="mt-1 text-[18px] font-bold tabular-nums text-[#90e0a7] lg:text-[27px]">
              {formatAmount(summary.paid)}
            </p>
          </div>
          <div className="rounded-[12px] border border-[#2d2a2e] bg-[#191919] p-3 lg:p-4">
            <p className="text-[13px] font-medium text-[#b7b0bc]">Pendiente</p>
            <p className="mt-1 text-[18px] font-bold tabular-nums text-[#d9b2ff] lg:text-[27px]">
              {formatAmount(summary.pending)}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-[12px] border border-[#2d2a2e] bg-[#191919] p-[14px]">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[12px] font-semibold text-[#b7b0bc]">Pagos del mes</p>
          <p className="text-[12px] font-semibold text-[#d9b2ff]">
            {summary.paidCount} de {summary.totalCount} pagados
          </p>
        </div>
        <div className="mt-3 flex h-[5px] gap-1">
          {summary.segments.length === 0 ? (
            <div className="h-full flex-1 rounded-[2.5px] bg-[#302a36]" />
          ) : (
            summary.segments.map((paid, index) => (
              <div
                key={index}
                className={`h-full flex-1 rounded-[2.5px] ${paid ? 'bg-[#a855f7]' : 'bg-[#302a36]'}`}
              />
            ))
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-[20px] font-semibold text-[#d9b2ff]">Pagos recurrentes</h2>
        <p className="text-[12px] font-medium text-[#a9a4ae]">
          {expenses.length} {expenses.length === 1 ? 'gasto' : 'gastos'}
        </p>
      </div>

      {expenses.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <img src="/mascot/ghost-empty.svg" alt="" className="h-44 w-44" />
          <p className="max-w-md text-[14px] text-[#b7b0bc]">
            Aún no tienes gastos fijos. Agrega uno para anticipar lo que queda por pagar.
          </p>
          {newExpenseCta}
        </div>
      ) : (
        <ExpenseList
          expenses={expenses}
          runs={runs}
          categoryName={categoryName}
          accountName={accountName}
          formatAmount={formatAmount}
          onEdit={(expense) => {
            setEditing(expense)
            setFormOpen(true)
          }}
          onTogglePause={handleTogglePause}
          onDelete={handleDelete}
          onConfirm={(expense, run) => setConfirmTarget({ expense, run })}
          onRetry={handleRetry}
          onSkip={handleSkip}
        />
      )}

      <FixedExpenseFormModal
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open)
          if (!open) setEditing(null)
        }}
        expense={editing}
        accounts={accounts}
        categories={categories as Category[]}
        currency={currency}
        onSaved={refresh}
      />

      <ConfirmPaymentModal
        open={confirmTarget != null}
        onOpenChange={(open) => {
          if (!open) setConfirmTarget(null)
        }}
        expense={confirmTarget?.expense ?? null}
        run={confirmTarget?.run ?? null}
        accounts={accounts}
        currency={currency}
        onConfirmed={refresh}
      />
    </section>
  )
}
