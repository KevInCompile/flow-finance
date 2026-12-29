'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import PageHeader from '@/app/components/PrivateLayout/PageHeader'
import SectionBar from '@/app/components/PrivateLayout/SectionBar'
import { parseColombianAmount } from '@/lib/gmail/parser/amount'
import useAccounts from '@/app/private/accounts/hooks/useAccounts'
import useCategories, { type Category } from '@/app/private/resume/hooks/useCategories'
import { formatCurrency } from '@/app/private/resume/utils/formatPrice'
import CorrectModal from './components/CorrectModal'
import DuplicateDialog from './components/DuplicateDialog'
import ReviewList from './components/ReviewList'
import usePendingMovements from './hooks/usePendingMovements'
import Loading from './loading'
import type { CorrectForm, PendingItem } from './types'

function parseCorrectAmount(raw: string): number | null {
  const parsed = parseColombianAmount(String(raw).trim())
  if (parsed == null) return null
  if (Number(parsed.toFixed(2)) !== parsed) return null
  if (parsed < 0.01) return null
  return parsed
}

export default function ReviewPage() {
  const { items, setItems, loading, error, refresh } = usePendingMovements()
  const { data: accounts } = useAccounts()
  const { categories } = useCategories()
  const [currency, setCurrency] = useState('COP')
  const [busyId, setBusyId] = useState<number | null>(null)
  const [correctItem, setCorrectItem] = useState<PendingItem | null>(null)
  const [highlightMissing, setHighlightMissing] = useState(false)
  const [duplicateItem, setDuplicateItem] = useState<PendingItem | null>(null)
  const [duplicateBusy, setDuplicateBusy] = useState(false)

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

  const formatAmount = useCallback(
    (value: number, direction: 'expense' | 'income') => {
      void currency
      const formatted = formatCurrency(value)
      return direction === 'expense' ? `−${formatted}` : `+${formatted}`
    },
    [currency],
  )

  const removeItem = (id: number) => {
    setItems((current) => current.filter((item) => item.id !== id))
  }

  const needsCorrection = (item: PendingItem) => {
    if (item.accountId == null) return true
    if (item.direction === 'expense' && item.categoryId == null) return true
    return false
  }

  const confirmItem = async (
    item: PendingItem,
    options: { acceptPossibleDuplicate?: boolean; patch?: CorrectForm } = {},
  ) => {
    if (!options.acceptPossibleDuplicate && item.possibleDuplicateOf != null) {
      setDuplicateItem(item)
      return
    }
    if (!options.patch && needsCorrection(item)) {
      setDuplicateItem(null)
      setDuplicateBusy(false)
      setHighlightMissing(true)
      setCorrectItem(item)
      return
    }

    setBusyId(item.id)
    try {
      const body: Record<string, unknown> = {}
      if (options.acceptPossibleDuplicate) body.acceptPossibleDuplicate = true
      if (options.patch) {
        const amount = parseCorrectAmount(options.patch.amount)
        if (amount == null) {
          toast.error('Monto inválido')
          return
        }
        body.amount = amount
        body.description = options.patch.description
        body.movementDate = options.patch.movementDate
        body.accountId = Number(options.patch.accountId)
        body.categoryId = options.patch.categoryId
          ? Number(options.patch.categoryId)
          : null
      }

      const response = await fetch(`/api/pending-movements/${item.id}/confirm`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await response.json().catch(() => null)

      if (response.status === 409 && data?.error === 'already_resolved') {
        toast.error('Este movimiento ya fue revisado')
        await refresh()
        return
      }
      if (response.status === 409 && data?.error === 'possible_duplicate') {
        setDuplicateItem(item)
        return
      }
      if (
        !response.ok &&
        (data?.error === 'Account not found' || data?.error === 'Category not found')
      ) {
        setDuplicateItem(null)
        setDuplicateBusy(false)
        setHighlightMissing(true)
        setCorrectItem(item)
        return
      }
      if (!response.ok) {
        toast.error('No se pudo confirmar el movimiento')
        return
      }

      removeItem(item.id)
      toast.success('Movimiento registrado')
      setCorrectItem(null)
      setDuplicateItem(null)
    } catch {
      toast.error('No se pudo confirmar el movimiento')
    } finally {
      setBusyId(null)
      setDuplicateBusy(false)
    }
  }

  const discardItem = async (item: PendingItem) => {
    setBusyId(item.id)
    try {
      const response = await fetch(`/api/pending-movements/${item.id}/discard`, {
        method: 'POST',
      })
      const data = await response.json().catch(() => null)
      if (response.status === 409 && data?.error === 'already_resolved') {
        toast.error('Este movimiento ya fue revisado')
        await refresh()
        return
      }
      if (!response.ok) {
        toast.error('No se pudo descartar el movimiento')
        return
      }
      removeItem(item.id)
      toast.success('Movimiento descartado')
      setDuplicateItem(null)
    } catch {
      toast.error('No se pudo descartar el movimiento')
    } finally {
      setBusyId(null)
      setDuplicateBusy(false)
    }
  }

  const saveChanges = async (form: CorrectForm) => {
    if (!correctItem) return
    const amount = parseCorrectAmount(form.amount)
    if (amount == null) {
      toast.error('Monto inválido. Usa formato colombiano, por ejemplo 18.000 o 12,5.')
      return
    }
    const response = await fetch(`/api/pending-movements/${correctItem.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount,
        description: form.description,
        movementDate: form.movementDate,
        accountId: form.accountId ? Number(form.accountId) : null,
        categoryId: form.categoryId ? Number(form.categoryId) : null,
      }),
    })
    const data = await response.json().catch(() => null)
    if (!response.ok) {
      toast.error(data?.error || 'No se pudieron guardar los cambios')
      return
    }
    setItems((current) =>
      current.map((item) => (item.id === correctItem.id ? (data.item as PendingItem) : item)),
    )
    setCorrectItem(null)
    setHighlightMissing(false)
    toast.success('Cambios guardados')
  }

  const saveAndConfirm = async (form: CorrectForm) => {
    if (!correctItem) return
    if (!form.accountId || (correctItem.direction === 'expense' && !form.categoryId)) {
      setHighlightMissing(true)
      toast.error(
        !form.accountId && correctItem.direction === 'expense' && !form.categoryId
          ? 'Elige una cuenta y una categoría para confirmar.'
          : !form.accountId
            ? 'Elige una cuenta para confirmar.'
            : 'Elige una categoría para confirmar.',
      )
      return
    }
    const amount = parseCorrectAmount(form.amount)
    if (amount == null) {
      toast.error('Monto inválido. Usa formato colombiano, por ejemplo 18.000 o 12,5.')
      return
    }
    await confirmItem(correctItem, {
      patch: { ...form, amount: String(amount) },
      acceptPossibleDuplicate: correctItem.possibleDuplicateOf != null,
    })
  }

  if (loading) return <Loading />

  return (
    <section className="flex flex-col gap-[18px] xl:gap-6">
      <PageHeader
        title="Por revisar"
        subtitle="Confirma, corrige o descarta los movimientos detectados antes de registrarlos."
      />

      <SectionBar
        title="Pendientes"
        action={
          <span className="text-[12px] font-medium text-[#a9a4ae]">
            {items.length === 1 ? '1 movimiento' : `${items.length} movimientos`}
          </span>
        }
      />

      {error ? (
        <div className="rounded-[12px] bg-[#2b2021] p-4 text-[#f87171]">
          <p className="text-sm">{error}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="mt-3 inline-flex min-h-[44px] items-center rounded-[8px] bg-[#242424] px-4 text-[13px] font-semibold text-[#f5f2f6]"
          >
            Reintentar
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-[12px] border border-[#2d2a2e] bg-[#191919] px-6 py-10 text-center">
          <img src="/mascot/ghost-empty.svg" alt="" className="h-44 w-44" />
          <p className="text-[16px] font-semibold text-[#f5f2f6]">
            No tienes movimientos por revisar.
          </p>
          <p className="max-w-md text-[14px] text-[#b7b0bc]">
            Los gastos detectados desde Gmail o el Atajo de iPhone aparecerán aquí.
          </p>
          <Link
            href="/private/settings"
            className="inline-flex min-h-[44px] items-center text-[13px] font-semibold text-[#d9b2ff] underline-offset-4 hover:underline"
          >
            Ir a Configuración
          </Link>
        </div>
      ) : (
        <ReviewList
          items={items}
          formatAmount={formatAmount}
          busyId={busyId}
          onConfirm={(item) => void confirmItem(item)}
          onCorrect={(item) => {
            setHighlightMissing(false)
            setCorrectItem(item)
          }}
          onDiscard={(item) => void discardItem(item)}
          onReviewDuplicate={(item) => setDuplicateItem(item)}
        />
      )}

      <CorrectModal
        item={correctItem}
        accounts={accounts}
        categories={categories as Category[]}
        open={correctItem != null}
        highlightMissing={highlightMissing}
        onOpenChange={(open) => {
          if (!open) {
            setCorrectItem(null)
            setHighlightMissing(false)
          }
        }}
        onSave={saveChanges}
        onSaveAndConfirm={saveAndConfirm}
      />

      <DuplicateDialog
        item={duplicateItem}
        open={duplicateItem != null}
        busy={duplicateBusy}
        formatAmount={formatAmount}
        onOpenChange={(open) => {
          if (!open) {
            setDuplicateItem(null)
            setDuplicateBusy(false)
          }
        }}
        onDiscard={() => {
          if (!duplicateItem) return
          setDuplicateBusy(true)
          void discardItem(duplicateItem)
        }}
        onRegisterAnyway={() => {
          if (!duplicateItem) return
          const item = duplicateItem
          setDuplicateItem(null)
          setDuplicateBusy(false)
          void confirmItem(item, { acceptPossibleDuplicate: true })
        }}
      />
    </section>
  )
}
