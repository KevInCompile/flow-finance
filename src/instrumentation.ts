export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return
  const { installNeonRetry } = await import('@/lib/neon-retry')
  installNeonRetry()
}
