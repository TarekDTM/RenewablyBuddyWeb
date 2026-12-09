'use client'

import { Link as NextLink } from '../../i18n/navigation'
import { useI18n } from '../../i18n/I18nProvider'
import { Box, HStack, Text } from '@chakra-ui/react'

/** Brand mark: a sun over a horizon, drawn inline so it needs no asset. */
export default function Logo({ href = '/' }: { href?: string }) {
  const { t } = useI18n()
  return (
    <NextLink href={href} aria-label={t.common.homeLink}>
      <HStack gap={2}>
        <Box as="span" color="brand.600" display="inline-flex">
          <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
            <circle cx="14" cy="15" r="6" fill="currentColor" />
            {[0, 45, 90, 135, 180].map((angle) => (
              <line
                key={angle}
                x1="14"
                y1="15"
                x2={14 + 11 * Math.cos(((180 + angle) * Math.PI) / 180)}
                y2={15 + 11 * Math.sin(((180 + angle) * Math.PI) / 180)}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="0 8 4"
              />
            ))}
            <line x1="2" y1="22" x2="26" y2="22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </Box>
        <Text fontWeight="bold" fontSize="lg" color="app.foreground">
          {t.common.appName}
        </Text>
      </HStack>
    </NextLink>
  )
}
