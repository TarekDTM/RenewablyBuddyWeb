"use client"

import { Card, Heading, SimpleGrid, Skeleton, Stack, Stat, Text } from "@chakra-ui/react"
import { useI18n } from "@/i18n/I18nProvider"
import MonthlyBarChart from "@/components/charts/MonthlyBarChart"
import { useMonthlyKWhFromBill } from "@/hooks/api/useProjects"
import type { Project, SolarEstimate } from "@/network/types"
import {
  DAYS_PER_MONTH,
  facing,
  PEAK_SUN_HOURS,
  PERFORMANCE_RATIO,
  suggestedSystemKWp,
  yieldRange,
} from "@/lib/solar"

export interface EstimateState {
  data?: SolarEstimate
  isLoading: boolean
  error: Error | null
}

/** The sizing estimate: what the bill, appliances and local sunshine say about the system needed. */
export default function PlanCard({
  project,
  currency,
  estimate,
}: {
  project: Project
  currency: string
  estimate: EstimateState
}) {
  const { t, f } = useI18n()
  const pl = t.plan
  // The API works the kWh out with the project's tariff.
  const billQuote = useMonthlyKWhFromBill(project)
  const monthlyFromBill = billQuote.data ?? null
  const dailyFromAppliances = project.daily_load_kwh !== null ? Number(project.daily_load_kwh) : null
  // Prefer the appliance list; fall back to the bill.
  const daily = dailyFromAppliances ?? (monthlyFromBill !== null ? monthlyFromBill / DAYS_PER_MONTH : null)
  const basis = dailyFromAppliances !== null ? pl.fromAppliances : pl.fromBill

  const local = estimate.data
  const suggested = daily !== null ? suggestedSystemKWp(daily, local) : null
  const installed = project.system_kwp !== null ? Number(project.system_kwp) : null
  // Chart the installed system when there is one, otherwise the suggestion.
  const chartKWp = installed ?? suggested
  const hasLocation = project.latitude !== null && project.longitude !== null

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <Heading size="md">{pl.title}</Heading>
      </Card.Header>
      <Card.Body gap={5}>
        <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
          <Stat.Root>
            <Stat.Label>{pl.monthlyBill}</Stat.Label>
            <Stat.ValueText>{f.money(project.monthly_bill, currency)}</Stat.ValueText>
          </Stat.Root>
          <Stat.Root>
            <Stat.Label>{pl.monthlyFromBill}</Stat.Label>
            <Stat.ValueText>
              {f.number(monthlyFromBill, 0)} <Stat.ValueUnit>kWh</Stat.ValueUnit>
            </Stat.ValueText>
          </Stat.Root>
          <Stat.Root>
            <Stat.Label>{pl.dailyUse}</Stat.Label>
            <Stat.ValueText>
              {f.number(daily, 1)} <Stat.ValueUnit>kWh</Stat.ValueUnit>
            </Stat.ValueText>
            <Stat.HelpText>{basis}</Stat.HelpText>
          </Stat.Root>
          <Stat.Root>
            <Stat.Label>{pl.suggested}</Stat.Label>
            {estimate.isLoading ? (
              <Skeleton h="8" w="20" />
            ) : (
              <Stat.ValueText>
                {f.number(suggested, 1)} <Stat.ValueUnit>kWp</Stat.ValueUnit>
              </Stat.ValueText>
            )}
            {installed !== null && <Stat.HelpText>{pl.installed(f.number(installed, 2))}</Stat.HelpText>}
          </Stat.Root>
        </SimpleGrid>

        {local && chartKWp !== null && (
          <MonthlyBarChart
            title={pl.chartTitle(f.number(chartKWp, 1))}
            bars={local.months.map((m) => ({
              month: `2001-${String(m.month).padStart(2, "0")}`,
              value: m.monthly_kwh_per_kwp * chartKWp,
            }))}
            labelOf={(month) => f.month(Number(month.slice(5)))}
            formatValue={(v) => (v === null ? "—" : `${f.number(v, 0)} kWh`)}
            color="var(--chakra-colors-chart-solar)"
            reference={
              daily !== null
                ? { value: daily * DAYS_PER_MONTH, label: pl.yourUse(f.number(daily * DAYS_PER_MONTH, 0)) }
                : undefined
            }
          />
        )}

        <Stack gap={1}>
          {local ? (
            <Text fontSize="xs" color="app.muted">
              {(() => {
                const range = yieldRange(local)
                return pl.basis({
                  source: local.source,
                  slope: local.slope_deg,
                  facing: pl.directions[facing(local.azimuth_deg)],
                  daily: f.number(local.daily_kwh_per_kwp, 2),
                  low: pl.yieldIn(f.number(range.low.kwh, 2), f.month(range.low.month, "long")),
                  high: pl.yieldIn(f.number(range.high.kwh, 2), f.month(range.high.month, "long")),
                  losses: local.system_loss_pct,
                })
              })()}
            </Text>
          ) : (
            <Text fontSize="xs" color="app.muted">
              {!hasLocation
                ? pl.addLocation
                : estimate.error
                  ? pl.noSunData
                  : pl.loadingSun}
              {pl.rough(PEAK_SUN_HOURS, Math.round(PERFORMANCE_RATIO * 100))}
            </Text>
          )}
          <Text fontSize="xs" color="app.muted">
            {pl.confirm}
            {project.tariff_scheme_id !== null && billQuote.isLoading && pl.tiersLoading}
          </Text>
        </Stack>
      </Card.Body>
    </Card.Root>
  )
}
