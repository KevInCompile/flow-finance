'use client'

import { useCallback, useEffect, useState } from 'react'
import type { PendingItem } from '../types'

export default function usePendingMovements() {
  const [items, setItems] = useState<PendingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/api/pending-movements')
      const data = await response.json().catch(() => null)
      if (!response.ok) {
        setError(data?.error || 'No se pudieron cargar los movimientos')
        setItems([])
        return
      }
      setItems((data?.items || []) as PendingItem[])
    } catch {
      setError('No se pudieron cargar los movimientos')
      setItems([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return { items, setItems, loading, error, refresh }
}
