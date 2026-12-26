import { withAuth } from 'next-auth/middleware'

export default withAuth({
  pages: {
    signIn: '/forbbiden',
  },
})

export const config = {
  matcher: ['/private/:path*'],
}
