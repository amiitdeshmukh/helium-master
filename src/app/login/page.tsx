"use client"
import { Button, buttonVariants } from '@/components/ui'
import { useState, useEffect } from 'react'
import { signIn } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useClientSession } from '@/hooks/use-client-session'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { cn, revalidate } from 'atomic-utils'
import { LogoIcon } from '@/components/ui/logo'
import Icon from 'bs-icon'

export default function LoginPage() {
    const router = useRouter()
    const { data: session } = useClientSession()

    useEffect(() => {
        if (session) {
            router.push("/")
        }
    }, [session, router])


    const attemptGoogleSignin = () => {
        signIn('google', {
            callbackUrl: location.href.replace('/login', '/')
        })
            .then(() => {
                // Try to get the new session from API
                revalidate('GET /auth/session')
            })
            .catch(err => {
                console.log(err)
            })
    }

    return (
        <div className='h-screen w-screen flex items-center justify-center px-0 overflow-hidden'>
            <Link
                href="/"
                className={cn(
                    buttonVariants({ variant: "outline" }),
                    "absolute left-4 top-4 md:left-8 md:top-8 bg-background",
                )}
            >
                <>
                    <ChevronLeft className="size-4" />
                    Back
                </>
            </Link>
            <div className="hidden w-full h-full bg-muted lg:block bg-cover bg-center bg-no-repeat select-none">
                <img
                    src="/images/login/main.jpg"
                    alt="register-bg"
                    className="w-full h-full object-cover"
                />
            </div>


            <div className="p-4 lg:p-8 max-w-lg">
                <div className="mx-auto flex w-full flex-col justify-center space-y-6 sm:w-[350px]">
                    <div className="flex flex-col space-y-4 text-center">
                        <LogoIcon className="mx-auto size-10 rounded-md" />
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Welcome back
                        </h1>


                    </div>
                    <div className="flex flex-col px-8 gap-4">
                        <Button onClick={attemptGoogleSignin} variant='outline' size='lg'>
                            <Icon name='google' />
                            Sign in with Google
                        </Button>
                        <p className="text-center text-sm text-muted-foreground">
                            Having problems logging in? <br />
                            <Link
                                href="/register"
                                className="hover:text-brand underline underline-offset-4"
                            >
                                Contact support.
                            </Link>
                        </p>
                    </div>

                </div>
            </div>

        </div>
    )
}