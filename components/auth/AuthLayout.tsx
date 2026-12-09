'use client'

import type { ReactNode } from 'react'
import { Box, Flex, Heading, HStack, Stack, Text } from '@chakra-ui/react'
import Logo from '../layout/Logo'
import LanguageSwitch from '../layout/LanguageSwitch'
import { useI18n } from '../../i18n/I18nProvider'

/** Two-column frame for the sign-in, sign-up and account-recovery pages. */
export default function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: ReactNode
  children: ReactNode
}) {
  const { t } = useI18n()
  return (
    <Flex minH="100vh">
      <Flex flex="1" direction="column" px={{ base: 6, md: 12 }} py={8} bg="app.surface">
        <HStack justify="space-between">
          <Logo />
          <LanguageSwitch />
        </HStack>
        <Flex flex="1" align="center">
          <Stack gap={8} w="full" maxW="sm" mx="auto" py={10}>
            <Stack gap={2}>
              <Heading size="2xl">{title}</Heading>
              {subtitle && <Text color="app.muted">{subtitle}</Text>}
            </Stack>
            {children}
          </Stack>
        </Flex>
      </Flex>
      <Flex
        flex="1"
        display={{ base: 'none', lg: 'flex' }}
        direction="column"
        justify="flex-end"
        p={12}
        color="white"
        bgGradient="to-br"
        gradientFrom="brand.700"
        gradientTo="brand.900"
      >
        <Box maxW="md">
          <Heading size="3xl" lineHeight="short">
            {t.authLayout.heroLine1}
            <br />
            {t.authLayout.heroLine2}
          </Heading>
          <Text mt={4} fontSize="lg" color="brand.100">
            {t.authLayout.heroBody}
          </Text>
        </Box>
      </Flex>
    </Flex>
  )
}
