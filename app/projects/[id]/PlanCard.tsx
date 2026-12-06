"use client"

import { Card, Heading, SimpleGrid, Skeleton, Stack, Stat, Text } from "@chakra-ui/react"
import MonthlyBarChart from "../../../components/charts/MonthlyBarChart"
import type { Project, SolarEstimate, TariffScheme } from "../../../network/types"
import {
  DAYS_PER_MONTH,
  facing,
  formatMoney,
  formatNumber,
  monthlyKWhFromBill,
  PEAK_SUN_HOURS,
  PERFORMANCE_RATIO,
  suggestedSystemKWp,
  yieldRange,
} from "../../../lib/solar"

const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

export interface EstimateState {
  data?: SolarEstimate
  isLoading: boolean
  error: Error | null
}

/** The sizing estimate: what the bill, appliances and local sunshine say about the system needed. */
export default function PlanCard({
  project,
  scheme,
  currency,
  estimate,
}: {
  project: Project
  scheme?: TariffScheme
  currency: string
  estimate: EstimateState
}) {
  const monthlyFromBill = monthlyKWhFromBill(Number(project.monthly_bill), project, scheme)
  const dailyFromAppliances = project.daily_load_kwh !== null ? Number(project.daily_load_kwh) : null
  // Prefer the appliance list; fall back to the bill.
  const daily = dailyFromAppliances ?? (monthlyFromBill !== null ? monthlyFromBill / DAYS_PER_MONTH : null)
  const basis = dailyFromAppliances !== null ? "your appliance list" : "your monthly bill"

  const local = estimate.data
  const suggested = daily !== null ? suggestedSystemKWp(daily, local) : null
  const installed = project.system_kwp !== null ? Number(project.system_kwp) : null
  // Chart the installed system when there is one, otherwise the suggestion.
  const chartKWp = installed ?? suggested
  const hasLocation = project.latitude !== null && project.longitude !== null

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <Heading size="md">Your solar plan</Heading>
      </Card.Header>
      <Card.Body gap={5}>
        <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
          <Stat.Root>
            <Stat.Label>Monthly bill</Stat.Label>
            <Stat.ValueText>{formatMoney(project.monthly_bill, currency)}</Stat.ValueText>
          </Stat.Root>
          <Stat.Root>
            <Stat.Label>Monthly use (from bill)</Stat.Label>
            <Stat.ValueText>
              {formatNumber(monthlyFromBill, 0)} <Stat.ValueUnit>kWh</Stat.ValueUnit>
            </Stat.ValueText>
          </Stat.Root>
          <Stat.Root>
            <Stat.Label>Daily use</Stat.Label>
            <Stat.ValueText>
              {formatNumber(daily, 1)} <Stat.ValueUnit>kWh</Stat.ValueUnit>
            </Stat.ValueText>
            <Stat.HelpText>from {basis}</Stat.HelpText>
          </Stat.Root>
          <Stat.Root>
            <Stat.Label>Suggested panels</Stat.Label>
            {estimate.isLoading ? (
              <Skeleton h="8" w="20" />
            ) : (
              <Stat.ValueText>
                {formatNumber(suggested, 1)} <Stat.ValueUnit>kWp</Stat.ValueUnit>
              </Stat.ValueText>
            )}
            {installed !== null && <Stat.HelpText>installed: {formatNumber(installed, 2)} kWp</Stat.HelpText>}
          </Stat.Root>
        </SimpleGrid>

        {local && chartKWp !== null && (
          <MonthlyBarChart
            title={`Expected output of ${formatNumber(chartKWp, 1)} kWp per month (kWh)`}
            bars={local.months.map((m) => ({
              month: `2001-${String(m.month).padStart(2, "0")}`,
              value: m.monthly_kwh_per_kwp * chartKWp,
            }))}
            labelOf={(month) => SHORT_MONTHS[Number(month.slice(5)) - 1]}
            formatValue={(v) => (v === null ? "—" : `${formatNumber(v, 0)} kWh`)}
            color="var(--chakra-colors-chart-solar)"
            reference={
              daily !== null
                ? { value: daily * DAYS_PER_MONTH, label: `Your use: about ${formatNumber(daily * DAYS_PER_MONTH, 0)} kWh/month` }
                : undefined
            }
          />
        )}

        <Stack gap={1}>
          {local ? (
            <Text fontSize="xs" color="app.muted">
              {(() => {
                const range = yieldRange(local)
                return (
                  `Based on ${local.source} for this location: 1 kWp of panels, tilted ${local.slope_deg}° and facing ` +
                  `${facing(local.azimuth_deg)}, makes ${formatNumber(local.daily_kwh_per_kwp, 2)} kWh a day on average, ` +
                  `from ${range.low} to ${range.high}, after ${local.system_loss_pct}% system losses. ` +
                  "The suggestion covers your use on an average day; winter months produce less."
                )
              })()}
            </Text>
          ) : (
            <Text fontSize="xs" color="app.muted">
              {!hasLocation
                ? "Add the site's location (Edit project) for an estimate based on local sunshine. Until then: "
                : estimate.error
                  ? "Local sunshine data is unavailable right now, so this uses a typical figure: "
                  : "Loading local sunshine data… Meanwhile: "}
              rough estimate assuming {PEAK_SUN_HOURS} peak sun hours a day and {Math.round(PERFORMANCE_RATIO * 100)}%
              system efficiency.
            </Text>
          )}
          <Text fontSize="xs" color="app.muted">
            A solar installer should confirm the final size.
            {project.tariff_scheme_id !== null && !scheme && " The tariff's tiers are still loading or unavailable."}
          </Text>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
