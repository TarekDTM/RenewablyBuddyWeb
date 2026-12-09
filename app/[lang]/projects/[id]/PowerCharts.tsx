"use client"

import { useMemo, useState } from "react"
import { Card, Flex, Heading, Skeleton, Stack, Text } from "@chakra-ui/react"
import SegmentedControl from "@/components/motion/SegmentedControl"
import TimeSeriesChart, { type Series, type TimePoint } from "@/components/charts/TimeSeriesChart"
import FormAlert from "@/components/ui/FormAlert"
import { useTelemetry } from "@/hooks/api/useProjects"
import { errorMessage } from "@/network/responses"
import { useI18n } from "@/i18n/I18nProvider"

const RANGES = {
  day: { resolution: "5min" as const },
  week: { resolution: "hour" as const },
}

export default function PowerCharts({ projectId }: { projectId: number }) {
  const [range, setRange] = useState<keyof typeof RANGES>("day")
  const telemetry = useTelemetry(projectId, RANGES[range].resolution)
  const { t, f } = useI18n()

  const POWER_SERIES: Series[] = [
    { key: "pv", label: t.live.solar, color: "var(--chakra-colors-chart-solar)" },
    { key: "load", label: t.live.load, color: "var(--chakra-colors-chart-load)" },
    { key: "grid", label: t.live.grid, color: "var(--chakra-colors-chart-grid)" },
  ]
  const BATTERY_SERIES: Series[] = [{ key: "soc", label: t.live.battery, color: "var(--chakra-colors-chart-solar)" }]

  const formatTime = (d: Date) =>
    range === "day"
      ? f.time(d, { hour: "2-digit", minute: "2-digit" })
      : f.date(d, { weekday: "short", day: "numeric", hour: "2-digit" })

  const { power, battery, hasBattery } = useMemo(() => {
    const data = telemetry.data ?? []
    const toKW = (w: number | null) => (w === null ? null : w / 1000)
    return {
      power: data.map<TimePoint>((p) => ({
        time: new Date(p.bucket),
        values: { pv: toKW(p.pv_watts), load: toKW(p.load_watts), grid: toKW(p.grid_watts) },
      })),
      battery: data.map<TimePoint>((p) => ({ time: new Date(p.bucket), values: { soc: p.battery_soc_pct } })),
      hasBattery: data.some((p) => p.battery_soc_pct !== null),
    }
  }, [telemetry.data])

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <Flex justify="space-between" align="center" gap={3} flexWrap="wrap">
          <Heading size="md">{t.power.title}</Heading>
          <SegmentedControl
            label={t.power.range}
            value={range}
            onChange={setRange}
            options={(Object.keys(RANGES) as (keyof typeof RANGES)[]).map((key) => ({ value: key, label: t.power[key] }))}
          />
        </Flex>
      </Card.Header>
      <Card.Body>
        {telemetry.isPending ? (
          <Skeleton h="64" />
        ) : telemetry.error ? (
          <FormAlert status="error">{errorMessage(telemetry.error, t)}</FormAlert>
        ) : power.length === 0 ? (
          <Text color="app.muted">{t.power.noReadings}</Text>
        ) : (
          <Stack gap={8}>
            <TimeSeriesChart
              title={t.power.average}
              series={POWER_SERIES}
              points={power}
              unit="kW"
              digits={2}
              formatTime={formatTime}
            />
            <Text fontSize="xs" color="app.muted" mt={-4}>
              {t.power.gridNote}
            </Text>
            {hasBattery && (
              <TimeSeriesChart
                title={t.power.battery}
                series={BATTERY_SERIES}
                points={battery}
                unit="%"
                height={180}
                formatTime={formatTime}
              />
            )}
          </Stack>
        )}
      </Card.Body>
    </Card.Root>
  )
}
