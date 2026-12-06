"use client"

import { useState } from "react"
import { Heading, Stack, Text } from "@chakra-ui/react"
import RequireAuth from "../../components/auth/RequireAuth"
import LoadCalculator from "../../components/ui/loadCalculator"
import type { SelectedLoad } from "../../components/ui/loadCalculator/types"

export default function LoadCalculatorPage() {
  const [loads, setLoads] = useState<SelectedLoad[]>([])

  return (
    <RequireAuth>
      {() => (
        <Stack gap={6}>
          <Stack gap={1}>
            <Heading size="2xl">Load calculator</Heading>
            <Text color="app.muted">
              Add the appliances you use to see your daily electricity use and a suggested solar system size.
            </Text>
          </Stack>
          <LoadCalculator value={loads} onChange={setLoads} />
        </Stack>
      )}
    </RequireAuth>
  )
}
