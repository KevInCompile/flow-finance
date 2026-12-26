import { Session } from 'next-auth'
import { getSession } from '../session'
import { NextResponse } from 'next/server'

export type AuthenticatedSession = Session & {
  user: Session['user'] & { id: string }
}

export const authMiddleware = (
  handler: (request: Request, session: AuthenticatedSession) => Promise<NextResponse>,
) => {
  return async (request: Request) => {
    const session = await getSession()
    const userId = session?.user?.id
    if (!session || !userId) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 401 })
    }
    return handler(request, session as AuthenticatedSession)
  }
}
