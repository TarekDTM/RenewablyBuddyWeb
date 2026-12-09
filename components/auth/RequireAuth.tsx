'use client'

import { Suspense, use, useEffect, type ReactNode } from 'react'
import { browser } from 'react-dom'
import { useFullPathname, useRouter } from '../../i18n/navigation'
import { useI18n } from '../../i18n/I18nProvider'
import { Alert, Box, Button, Center, Container, Heading, Spinner, Stack, Text } from '@chakra-ui/react'
import { useSignedIn } from '../../lib/session'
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
  // Whether the user signed in is kept in localStorage, which only exists in the browser.
  use(browser('The signed-in state is stored in localStorage.'))

  const signedIn = useSignedIn()
  const router = useRouter()
  // ?next= carries the language prefix, so the user returns to the same page in the same language.
  const pathname = useFullPathname()
  const { t } = useI18n()
  const { data: user, error, isPending } = useCurrentUser()

  useEffect(() => {
    if (!signedIn) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`)
    }
  }, [signedIn, router, pathname])

  if (!signedIn) return <FullPageSpinner />
  if (error) {
    return (
      <Container maxW="md" py={16}>
        <Alert.Root status="error">
          <Alert.Indicator />
          <Alert.Title>{errorMessage(error, t)}</Alert.Title>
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
  const { t } = useI18n()

  return (
    <Container maxW="md" py={16}>
      <Stack gap={5}>
        <Heading size="xl">{t.activate.title}</Heading>
        <Text>{t.activate.noticeBody(user.email)}</Text>
        {resend.isSuccess && (
          <Alert.Root status="success">
            <Alert.Indicator />
            <Alert.Title>{t.activate.newOnItsWay}</Alert.Title>
          </Alert.Root>
        )}
        {resend.isError && (
          <Alert.Root status="error">
            <Alert.Indicator />
            <Alert.Title>{errorMessage(resend.error, t)}</Alert.Title>
          </Alert.Root>
        )}
        <Box display="flex" gap={3} flexWrap="wrap">
          <Button colorPalette="brand" onClick={() => router.push('/activate')}>
            {t.activate.haveCode}
          </Button>
          <Button variant="outline" loading={resend.isPending} onClick={() => resend.mutate(user.email)}>
            {t.activate.resend}
          </Button>
          <Button variant="ghost" onClick={() => logout.mutate(undefined, { onSettled: () => router.replace('/login') })}>
            {t.common.signOut}
          </Button>
        </Box>
      </Stack>
    </Container>
  )
}
