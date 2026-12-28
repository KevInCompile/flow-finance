import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Acceso restringido',
  description: 'Inicia sesión para acceder a tu panel de Ghost Finance.',
  robots: { index: false, follow: false },
  alternates: { canonical: '/forbbiden' },
}

export default function ForbbidenLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return children
}
