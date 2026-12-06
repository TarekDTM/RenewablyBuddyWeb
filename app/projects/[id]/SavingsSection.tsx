"use client"

import { Card, Heading, SimpleGrid, Skeleton, Stack, Stat, Text } from "@chakra-ui/react"
import MonthlyBarChart from "../../../components/charts/MonthlyBarChart"
import FormAlert from "../../../components/ui/FormAlert"
import { useSavings } from "../../../hooks/api/useProjects"
import { errorMessage } from "../../../network/responses"
import { expectedOutputKWh, formatMoney, formatNumber, MIN_HOURS_FOR_PERFORMANCE } from "../../../lib/solar"
import type { MonthlySavings, Project, SolarEstimate } from "../../../network/types"

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`
}

/**
 * How this month's solar output compares with PVGIS's expectation for the
 * installed system, over the hours that have readings.
 */
function Performance({ month, project, estimate }: { month: MonthlySavings; project: Project; estimate?: SolarEstimate }) {
  if (project.latitude === null || !estimate) return null
  if (project.system_kwp === null) {
    return (
      <Text fontSize="sm" color="app.muted">
        Enter your installed system size (Edit project) to compare your panels&apos; output with what they should
        produce here.
      </Text>
    )
  }
  if (month.pv_kwh === null) return null
  if (month.hours_with_data < MIN_HOURS_FOR_PERFORMANCE) {
    return (
      <Text fontSize="sm" color="app.muted">
        The comparison with expected output appears after 3 days of readings this month ({month.hours_with_data} hours
        so far).
      </Text>
    )
  }
  const expected = expectedOutputKWh(estimate, Number(project.system_kwp), Number(month.month.slice(5)), month.hours_with_data)
  if (!(expected > 0)) return null
  const ratio = month.pv_kwh / expected
  return (
    <Stack gap={3}>
      <Stat.Root>
        <Stat.Label>Solar output vs expected this month</Stat.Label>
        <Stat.ValueText>{formatNumber(ratio * 100, 0)}%</Stat.ValueText>
        <Stat.HelpText>
          {formatNumber(month.pv_kwh, 1)} of {formatNumber(expected, 1)} kWh expected from{" "}
          {formatNumber(Number(project.system_kwp), 2)} kWp over {formatNumber(month.hours_with_data / 24, 1)} days of
          readings
        </Stat.HelpText>
      </Stat.Root>
      {ratio < 0.8 && (
        <FormAlert status="warning">
          {"Your panels are producing well below what's typical here for this time of year. A cloudy spell can " +
            "explain it; if it lasts, check for dust, shading or a fault."}
        </FormAlert>
      )}
    </Stack>
  )
}

/** This month's savings plus a 12-month history. */
export default function SavingsSection({ project, estimate }: { project: Project; estimate?: SolarEstimate }) {
  const now = new Date()
  const to = monthKey(now)
  const from = monthKey(new Date(now.getFullYear(), now.getMonth() - 11, 1))
  const savings = useSavings(project.id, from, to)

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <Heading size="md">Savings</Heading>
      </Card.Header>
      <Card.Body>
        {savings.isPending ? (
          <Skeleton h="48" />
        ) : savings.error ? (
          <FormAlert status="error">{errorMessage(savings.error)}</FormAlert>
        ) : (
          (() => {
            const report = savings.data
            const current = report.months[report.months.length - 1]
            const anyData = report.months.some((m) => m.hours_with_data > 0)
            return (
              <Stack gap={6}>
                <FormAlert status="info">{report.warning}</FormAlert>
                <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
                  <Stat.Root>
                    <Stat.Label>Saved this month</Stat.Label>
                    <Stat.ValueText color="brand.fg">{formatMoney(current.savings, report.currency)}</Stat.ValueText>
                  </Stat.Root>
                  <Stat.Root>
                    <Stat.Label>Would have paid</Stat.Label>
                    <Stat.ValueText>{formatMoney(current.cost_without_solar, report.currency)}</Stat.ValueText>
                  </Stat.Root>
                  <Stat.Root>
                    <Stat.Label>Paid for grid power</Stat.Label>
                    <Stat.ValueText>{formatMoney(current.cost_with_solar, report.currency)}</Stat.ValueText>
                  </Stat.Root>
                  <Stat.Root>
                    <Stat.Label>Solar produced</Stat.Label>
                    <Stat.ValueText>
                      {formatNumber(current.pv_kwh, 1)} <Stat.ValueUnit>kWh</Stat.ValueUnit>
                    </Stat.ValueText>
                  </Stat.Root>
                </SimpleGrid>
                {anyData && <Performance month={current} project={project} estimate={estimate} />}
                {anyData ? (
                  <MonthlyBarChart
                    title={`Savings per month (${report.currency})`}
                    bars={report.months.map((m) => ({
                      month: m.month,
                      value: m.savings === null ? null : Number(m.savings),
                    }))}
                    formatValue={(v) => formatMoney(v, report.currency)}
                    color="var(--chakra-colors-chart-solar)"
                  />
                ) : (
                  <Text color="app.muted">No readings yet, so there are no savings to show.</Text>
                )}
                <Text fontSize="xs" color="app.muted">
                  {"Savings = what your whole load would have cost from the grid, minus what you paid for the energy you " +
                    "actually imported, priced with your tariff per calendar month. Exported energy isn't credited. " +
                    `Total for the last 12 months: ${formatMoney(report.total.savings, report.currency)}.`}
                </Text>
              </Stack>
            )
          })()
        )}
      </Card.Body>
    </Card.Root>
  )
}
