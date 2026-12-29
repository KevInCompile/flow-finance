'use client'

import { useEffect, useState } from 'react'
import { getUser } from '../services/get-user.service'

export default function useGetUser() {
  const [currency, setCurrency] = useState<string | null>(null)
  const [periodStartDay, setPeriodStartDay] = useState(1)
  const [loading, setLoading] = useState(true)
  const [dataSaved, setDataSaved] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function fetchUserCurrency() {
      setLoading(true)
      for (let attempt = 0; attempt < 3; attempt++) {
        const [error, result] = await getUser()
        if (cancelled) return
        if (!error && result) {
          setCurrency(result.currency)
          setPeriodStartDay(result.periodStartDay)
          setLoading(false)
          return
        }
        await new Promise((resolve) => setTimeout(resolve, 400 * (attempt + 1)))
      }
      if (!cancelled) setLoading(false)
    }

    fetchUserCurrency()
    return () => {
      cancelled = true
    }
  }, [dataSaved])

  return { currency, periodStartDay, loading, setDataSaved }
}
