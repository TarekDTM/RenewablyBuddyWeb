'use client'

import NextLink from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import type { ReactNode } from 'react'
import { Box, Button, Container, Flex, HStack, Link, Text } from '@chakra-ui/react'
import { useLogout } from '../../hooks/api/useAuth'
import type { User } from '../../network/types'
import Logo from './Logo'
import { TAB } from '../motion/PageTransition'

const NAV = [
  { href: '/dashboard', label: 'Projects' },
  { href: '/loadCalculator', label: 'Load calculator' },
  { href: '/profile', label: 'Account' },
]

export default function AppShell({ user, children }: { user: User; children: ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const logout = useLogout()

  return (
    <Box minH="100vh" bg="app.background">
      <Box
        as="header"
        position="sticky"
        top={0}
        zIndex="sticky"
        borderBottomWidth="1px"
        borderColor="app.border"
        css={{
          // iOS bar material: the page shows through, blurred.
          background: 'color-mix(in srgb, var(--chakra-colors-app-surface) 78%, transparent)',
          backdropFilter: 'saturate(180%) blur(20px)',
          WebkitBackdropFilter: 'saturate(180%) blur(20px)',
          viewTransitionName: 'site-header',
        }}
      >
        <Container maxW="6xl">
          <Flex h={16} align="center" justify="space-between" gap={4}>
            <Logo href="/dashboard" />
            <HStack as="nav" gap={1} display={{ base: 'none', md: 'flex' }}>
              {NAV.map((item) => {
                const active = pathname === item.href || pathname.startsWith(item.href + '/')
                return (
                  <Link
                    asChild
                    key={item.href}
                    px={3}
                    py={2}
                    rounded="md"
                    fontWeight="medium"
                    color={active ? 'brand.700' : 'app.muted'}
                    bg={active ? 'brand.50' : undefined}
                    _hover={{ textDecoration: 'none', bg: 'brand.50' }}
                    transition="background-color 240ms var(--ease-out-soft), color 240ms var(--ease-out-soft)"
                  >
                    <NextLink href={item.href} transitionTypes={TAB}>
                      {item.label}
                    </NextLink>
                  </Link>
                )
              })}
            </HStack>
            <HStack gap={3}>
              <Text fontSize="sm" color="app.muted" display={{ base: 'none', sm: 'block' }}>
                {user.name}
              </Text>
              <Button
                size="sm"
                variant="outline"
                loading={logout.isPending}
                onClick={() => logout.mutate(undefined, { onSettled: () => router.replace('/login') })}
              >
                Sign out
              </Button>
            </HStack>
          </Flex>
          <HStack as="nav" gap={1} pb={2} display={{ base: 'flex', md: 'none' }} overflowX="auto">
            {NAV.map((item) => (
              <Link asChild key={item.href} px={3} py={1} fontSize="sm" color="app.muted">
                <NextLink href={item.href} transitionTypes={TAB}>
                  {item.label}
                </NextLink>
              </Link>
            ))}
          </HStack>
        </Container>
      </Box>
      <Container as="main" maxW="6xl" py={8}>
        {children}
      </Container>
    </Box>
  )
}
