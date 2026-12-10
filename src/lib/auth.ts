import type { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'
import { installNeonRetry } from '@/lib/neon-retry'
import { isLocalDatabase } from '@/lib/db'
import { ensureUser } from '@/lib/user-lookup'

installNeonRetry()

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      try {
        if (!user.email) return false
        await ensureUser(user.email, user.name || user.email.split('@')[0])
        return true
      } catch (error) {
        console.error('Error in signIn callback:', error)
        return false
      }
    },
    async jwt({ token, user }) {
      const email = user?.email || token.email
      if (!email) return token
      if (!isLocalDatabase() && token.id) return token
      try {
        const row = await ensureUser(email, user?.name || token.name || email.split('@')[0])
        token.id = row.id
        token.name = row.username
      } catch (error) {
        console.error('Error in jwt callback:', error)
      }
      return token
    },
    async session({ session, token }) {
      if (token.id) {
        session.user.id = token.id
        if (token.name) session.user.name = token.name
      }
      return session
    },
  },
}
