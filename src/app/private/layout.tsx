import { redirect } from 'next/navigation'
import { getSession } from '@/app/api/session'
import { PrivateShell } from '@/app/components/Head/Head'

export default async function PrivateLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await getSession()
  if (!session?.user?.id) {
    redirect('/forbbiden')
  }

  return <PrivateShell>{children}</PrivateShell>
}
