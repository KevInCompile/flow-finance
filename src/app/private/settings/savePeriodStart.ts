export type SavePeriodStartResult =
  | { ok: true; message: string }
  | { ok: false; message: string }

export async function savePeriodStartDay(
  periodStartDay: number,
  fetchImpl: typeof fetch = fetch,
): Promise<SavePeriodStartResult> {
  try {
    const response = await fetchImpl('/api/get-user', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ period_start_day: periodStartDay }),
    })
    let data: { error?: string; message?: string } = {}
    try {
      data = await response.json()
    } catch {
      // Non-JSON responses still surface as a save failure below.
    }
    if (!response.ok) {
      return { ok: false, message: data.error || 'No se pudo guardar el inicio de mes' }
    }
    return { ok: true, message: data.message || 'Inicio de mes guardado' }
  } catch {
    return { ok: false, message: 'No se pudo guardar el inicio de mes' }
  }
}
