'use client'

import { Suspense, use, useEffect, type ReactNode } from 'react'
import { browser } from 'react-dom'
import { usePathname, useRouter } from 'next/navigation'
import { Alert, Box, Button, Center, Container, Heading, Spinner, Stack, Text } from '@chakra-ui/react'
import { useSession } from '../../lib/session'
import { useCurrentUser, useLogout, useResendActivation } from '../../hooks/api/useAuth'
import { errorMessage } from '../../network/responses'
import type { User } from '../../network/types'
import AppShell from '../layout/AppShell'
import PageTransition from '../motion/PageTransition'

export function FullPageSpinner() {
  return (
    <Center minH="60vh">
      <Spinner size="lg" color="brand.600" />
    </Center>
  )
}

/**
 * Shows `children` inside the app shell only to a signed-in, activated
 * user. Signed-out visitors go to /login and come back afterwards.
 */
export default function RequireAuth({ children }: { children: (user: User) => ReactNode }) {
  // The page transition sits outside the Suspense boundary so it is part
  // of the navigation itself; the header inside is anchored by name.
  return (
    <PageTransition>
      <Suspense fallback={<FullPageSpinner />}>
        <Guard>{children}</Guard>
      </Suspense>
    </PageTransition>
  )
}

function Guard({ children }: { children: (user: User) => ReactNode }) {
  // The session lives in localStorage, which only exists in the browser.
  use(browser('The session token is stored in localStorage.'))

  const token = useSession((s) => s.token)
  const router = useRouter()
  const pathname = usePathname()
  const { data: user, error, isPending } = useCurrentUser()

  useEffect(() => {
    if (!token) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    }
  }, [token, router, pathname])

  if (!token) return <FullPageSpinner />
  if (error) {
    return (
      <Container maxW="md" py={16}>
        <Alert.Root status="error">
          <Alert.Indicator />
          <Alert.Title>{errorMessage(error)}</Alert.Title>
        </Alert.Root>
      </Container>
    )
  }
  if (isPending || !user) return <FullPageSpinner />
  if (!user.activated) return <ActivateAccountNotice user={user} />

  return <AppShell user={user}>{children(user)}</AppShell>
}

function ActivateAccountNotice({ user }: { user: User }) {
  const resend = useResendActivation()
  const logout = useLogout()
  const router = useRouter()

  return (
    <Container maxW="md" py={16}>
      <Stack gap={5}>
        <Heading size="xl">Activate your account</Heading>
        <Text>
          We sent an activation link to <b>{user.email}</b>. Open it to finish setting up your account, then come
          back here.
        </Text>
        {resend.isSuccess && (
          <Alert.Root status="success">
            <Alert.Indicator />
            <Alert.Title>A new activation email is on its way.</Alert.Title>
          </Alert.Root>
        )}
        {resend.isError && (
          <Alert.Root status="error">
            <Alert.Indicator />
            <Alert.Title>{errorMessage(resend.error)}</Alert.Title>
          </Alert.Root>
        )}
        <Box display="flex" gap={3} flexWrap="wrap">
          <Button colorPalette="brand" onClick={() => router.push('/activate')}>
            I have a code
          </Button>
          <Button variant="outline" loading={resend.isPending} onClick={() => resend.mutate(user.email)}>
            Resend email
          </Button>
          <Button variant="ghost" onClick={() => logout.mutate(undefined, { onSettled: () => router.replace('/login') })}>
            Sign out
          </Button>
        </Box>
      </Stack>
    </Container>
  )
}
