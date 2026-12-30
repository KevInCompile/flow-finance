'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import debtsFetch from '../services/DebtsFetch'
import { Debt } from '../models/debts.models'
import deleteDebt from '../services/delete-debt.service'

export default function useDebts() {
  const [data, setData] = useState<Debt[]>([])
  const [loading, setLoading] = useState(true)

  const getData = async () => {
    try {
      const [error, result] = await debtsFetch()
      if (error || !Array.isArray(result)) {
        toast.error('Error al cargar deudas')
        return
      }
      setData(result)
    } catch {
      toast.error('Error al cargar deudas')
    } finally {
      setLoading(false)
    }
  }

  const actionDelete = async (id: number) => {
    const [error, message] = await deleteDebt(id)
    if (error) {
      toast.error('Error al eliminar la deuda')
      return false
    }
    setData((prev) => prev.filter((item) => item.id !== id))
    toast.success(message)
  }

  useEffect(() => {
    getData()
  }, [])

  return { data, loading, actionDelete, getData }
}
