import type { ReactNode } from 'react'
import { Box, Flex, Heading, Stack, Text } from '@chakra-ui/react'
import Logo from '../layout/Logo'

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
  return (
    <Flex minH="100vh">
      <Flex flex="1" direction="column" px={{ base: 6, md: 12 }} py={8} bg="app.surface">
        <Logo />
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
            Save money.
            <br />
            Save the planet.
          </Heading>
          <Text mt={4} fontSize="lg" color="brand.100">
            Size a solar system for your home or farm, then watch what it produces and saves, month by month.
          </Text>
        </Box>
      </Flex>
    </Flex>
  )
}
