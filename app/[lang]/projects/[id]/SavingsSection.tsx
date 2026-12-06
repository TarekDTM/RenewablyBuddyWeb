"use client"

import { useState } from "react"
import { Card, Heading, SimpleGrid, Skeleton, Stack, Stat, Text } from "@chakra-ui/react"
import MonthlyBarChart from "@/components/charts/MonthlyBarChart"
import FormAlert from "@/components/ui/FormAlert"
import { useSavings } from "@/hooks/api/useProjects"
import { errorMessage } from "@/network/responses"
import { expectedOutputKWh, MIN_HOURS_FOR_PERFORMANCE } from "@/lib/solar"
import { useI18n } from "@/i18n/I18nProvider"
import type { MonthlySavings, Project, SolarEstimate } from "@/network/types"

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

/**
 * How this month's solar output compares with PVGIS's expectation for the
 * installed system, over the hours that have readings.
 */
function Performance({ month, project, estimate }: { month: MonthlySavings; project: Project; estimate?: SolarEstimate }) {
  const { t, f } = useI18n()
  const s = t.savings
  const formatNumber = f.number
  if (project.latitude === null || !estimate) return null
  if (project.system_kwp === null) {
    return (
      <Text fontSize="sm" color="app.muted">
        {s.enterSize}
      </Text>
    )
  }
  if (month.pv_kwh === null) return null
  if (month.hours_with_data < MIN_HOURS_FOR_PERFORMANCE) {
    return (
      <Text fontSize="sm" color="app.muted">
        {s.afterThreeDays(month.hours_with_data)}
      </Text>
    )
  }
  const expected = expectedOutputKWh(estimate, Number(project.system_kwp), Number(month.month.slice(5)), month.hours_with_data)
  if (!(expected > 0)) return null
  const ratio = month.pv_kwh / expected
  return (
    <Stack gap={3}>
      <Stat.Root>
        <Stat.Label>{s.vsExpected}</Stat.Label>
        <Stat.ValueText>{f.pct(ratio)}</Stat.ValueText>
        <Stat.HelpText>
          {s.vsExpectedHelp(
            formatNumber(month.pv_kwh, 1),
            formatNumber(expected, 1),
            formatNumber(Number(project.system_kwp), 2),
            formatNumber(month.hours_with_data / 24, 1),
          )}
        </Stat.HelpText>
      </Stat.Root>
      {ratio < 0.8 && (
        <FormAlert status="warning">
          {s.lowWarning}
        </FormAlert>
      )}
    </Stack>
  )
}

/** This month's savings plus a 12-month history. */
export default function SavingsSection({ project, estimate }: { project: Project; estimate?: SolarEstimate }) {
  // Fixed for the component's life, so the query key doesn't change between renders.
  const [now] = useState(() => new Date())
  const to = monthKey(now)
  const from = monthKey(new Date(now.getFullYear(), now.getMonth() - 11, 1))
  const savings = useSavings(project.id, from, to)
  const { t, f } = useI18n()
  const s = t.savings
  const formatMoney = f.money
  const formatNumber = f.number

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <Heading size="md">{s.title}</Heading>
      </Card.Header>
      <Card.Body>
        {savings.isPending ? (
          <Skeleton h="48" />
        ) : savings.error ? (
          <FormAlert status="error">{errorMessage(savings.error, t)}</FormAlert>
        ) : (
          (() => {
            const report = savings.data
            const current = report.months[report.months.length - 1]
            // The headline is everything in the window (up to 12 months),
            // from the first month with readings; this month is a line below.
            const first = report.months.find((m) => m.hours_with_data > 0)
            const anyData = first !== undefined
            const total = report.total
            return (
              <Stack gap={6}>
                <FormAlert status="info">
                  {/* The API words its warnings in English; translate the one we know. */}
                  {report.warning && /no rates/i.test(report.warning) ? s.noRatesWarning : report.warning}
                </FormAlert>
                <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
                  <Stat.Root>
                    <Stat.Label>{s.savedSince(first ? f.monthYear(first.month) : f.monthYear(current.month))}</Stat.Label>
                    <Stat.ValueText color="brand.fg">{formatMoney(total.savings, report.currency)}</Stat.ValueText>
                  </Stat.Root>
                  <Stat.Root>
                    <Stat.Label>{s.wouldHavePaid}</Stat.Label>
                    <Stat.ValueText>{formatMoney(total.cost_without_solar, report.currency)}</Stat.ValueText>
                  </Stat.Root>
                  <Stat.Root>
                    <Stat.Label>{s.paidForGrid}</Stat.Label>
                    <Stat.ValueText>{formatMoney(total.cost_with_solar, report.currency)}</Stat.ValueText>
                  </Stat.Root>
                  <Stat.Root>
                    <Stat.Label>{s.solarProduced}</Stat.Label>
                    <Stat.ValueText>
                      {formatNumber(total.pv_kwh, 0)} <Stat.ValueUnit>kWh</Stat.ValueUnit>
                    </Stat.ValueText>
                  </Stat.Root>
                </SimpleGrid>
                {current.hours_with_data > 0 && (
                  <Text fontSize="sm" color="app.muted">
                    {s.thisMonth(
                      formatMoney(current.savings, report.currency),
                      formatNumber(current.pv_kwh, 1),
                      formatNumber(current.hours_with_data / 24, 1),
                    )}
                  </Text>
                )}
                {anyData && <Performance month={current} project={project} estimate={estimate} />}
                {anyData ? (
                  <MonthlyBarChart
                    title={s.chartTitle(report.currency)}
                    labelOf={(month) => f.monthYear(month)}
                    bars={report.months.map((m) => ({
                      month: m.month,
                      value: m.savings === null ? null : Number(m.savings),
                    }))}
                    formatValue={(v) => formatMoney(v, report.currency)}
                    color="var(--chakra-colors-chart-solar)"
                  />
                ) : (
                  <Text color="app.muted">{s.noReadings}</Text>
                )}
                <Text fontSize="xs" color="app.muted">
                  {s.explanation}
                </Text>
              </Stack>
            )
          })()
        )}
      </Card.Body>
    </Card.Root>
  )
}
