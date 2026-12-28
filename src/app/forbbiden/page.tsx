'use client'

import Gift from '@/../public/forbbiden.gif'
import { signIn, useSession } from 'next-auth/react'
import Image from 'next/image'
import Link from 'next/link'
import GoogleIcon from '../icons/GoogleIcon'

export default function Forbbiden() {
  const { status } = useSession()

  return (
    <div className="flex min-h-[70vh] w-full items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-[500px] flex-col items-center gap-6 rounded-[12px] border border-border bg-card p-5 text-center">
        <h1 className="text-xl font-semibold text-foreground">
          Log in to access your profile.
        </h1>
        <small className="text-sm italic font-medium text-muted-foreground">
          Don&apos;t try strange things
        </small>
        {status === 'authenticated' ? (
          <Link
            href="/"
            className="rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90"
          >
            Go to Profile
          </Link>
        ) : (
          <button
            className="m-auto flex items-center gap-2 rounded-md bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90"
            onClick={() => signIn('google')}
          >
            <GoogleIcon className="h-5 w-5" />
            Log In
          </button>
        )}
        <Image
          src={Gift}
          alt="Acceso no autorizado a Ghost Finance"
          className="rounded-container px-1 md:px-0"
          priority
        />
      </div>
    </div>
  )
}
