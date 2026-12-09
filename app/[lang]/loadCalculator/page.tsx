"use client"

import { useState } from "react"
import { Heading, Stack, Text } from "@chakra-ui/react"
import { useI18n } from "@/i18n/I18nProvider"
import RequireAuth from "@/components/auth/RequireAuth"
import LoadCalculator from "@/components/ui/loadCalculator"
import type { SelectedLoad } from "@/components/ui/loadCalculator/types"

export default function LoadCalculatorPage() {
  const [loads, setLoads] = useState<SelectedLoad[]>([])
  const { t } = useI18n()

  return (
    <RequireAuth>
      {() => (
        <Stack gap={6}>
          <Stack gap={1}>
            <Heading size="2xl">{t.loadCalculator.title}</Heading>
            <Text color="app.muted">{t.loadCalculator.intro}</Text>
          </Stack>
          <LoadCalculator value={loads} onChange={setLoads} />
        </Stack>
      )}
    </RequireAuth>
  )
}
