'use client'

import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import type { FixedExpenseRow, FixedExpenseRunRow } from '@/lib/fixed-expenses/types'

async function readJson(response: Response) {
  try {
    return await response.json()
  } catch {
    return null
  }
}

export default function useFixedExpenses() {
  const [expenses, setExpenses] = useState<FixedExpenseRow[]>([])
  const [runs, setRuns] = useState<FixedExpenseRunRow[]>([])
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    try {
      const [expensesRes, runsRes] = await Promise.all([
        fetch('/api/fixed-expenses', { cache: 'no-store' }),
        fetch('/api/fixed-expenses/runs?limit=100', { cache: 'no-store' }),
      ])
      const expensesJson = await readJson(expensesRes)
      const runsJson = await readJson(runsRes)

      if (!expensesRes.ok) {
        toast.error(expensesJson?.error || 'No se pudieron cargar los gastos fijos')
      } else {
        setExpenses(Array.isArray(expensesJson?.result) ? expensesJson.result : [])
      }

      if (!runsRes.ok) {
        toast.error(runsJson?.error || 'No se pudieron cargar los cobros')
      } else {
        setRuns(Array.isArray(runsJson?.result) ? runsJson.result : [])
      }
    } catch {
      toast.error('Error al cargar gastos fijos')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      try {
        await fetch('/api/fixed-expenses/process', { method: 'POST' })
      } catch {
        /* process is best-effort; list still loads */
      }
      if (!cancelled) await refresh()
    })()

    return () => {
      cancelled = true
    }
  }, [refresh])

  return { expenses, runs, loading, setExpenses, setRuns, refresh }
}
