"use client"

import { Card, Heading, HStack, SimpleGrid, Stack, Stat, Text } from "@chakra-ui/react"
import { useLatestTelemetry } from "@/hooks/api/useProjects"
import { errorMessage } from "@/network/responses"
import { useI18n } from "@/i18n/I18nProvider"
import type { Dictionary } from "@/i18n/dictionaries/en"
import type { Formatters } from "@/i18n/format"
import FormAlert from "@/components/ui/FormAlert"
import RollingValue from "@/components/motion/RollingValue"

function ago(iso: string, l: Dictionary["live"]) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 1) return l.justNow
  if (minutes < 60) return l.minAgo(minutes)
  const hours = Math.round(minutes / 60)
  if (hours < 48) return l.hoursAgo(hours)
  return l.daysAgo(Math.round(hours / 24))
}

function wattsWith(f: Formatters) {
  return (v: number | null) => {
    if (v === null) return "—"
    return Math.abs(v) >= 1000 ? `${f.number(v / 1000, 2)} kW` : `${f.number(v, 0)} W`
  }
}

/** The newest reading from each device. */
export default function LiveStatus({ projectId }: { projectId: number }) {
  const latest = useLatestTelemetry(projectId)
  const { t, f } = useI18n()
  const l = t.live
  const watts = wattsWith(f)
  const formatNumber = f.number

  if (latest.error) return <FormAlert status="error">{errorMessage(latest.error, t)}</FormAlert>
  if (!latest.data || latest.data.length === 0) return null

  return (
    <Stack>
      <Heading size="md">{l.title}</Heading>
      {latest.data.map((r) => (
        <Card.Root key={r.device_id} variant="subtle">
          <Card.Body gap={3}>
            <HStack justify="space-between">
              <Text fontWeight="medium">{r.device_name ?? l.device(r.device_id)}</Text>
              <Text fontSize="sm" color="app.muted">
                {l.reported(ago(r.recorded_at, l))}
              </Text>
            </HStack>
            <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
              <Stat.Root>
                <Stat.Label>{l.solar}</Stat.Label>
                <Stat.ValueText>
                  <RollingValue value={watts(r.pv_power_watts)} />
                </Stat.ValueText>
              </Stat.Root>
              <Stat.Root>
                <Stat.Label>{l.load}</Stat.Label>
                <Stat.ValueText>
                  <RollingValue value={watts(r.load_power_watts)} />
                </Stat.ValueText>
              </Stat.Root>
              <Stat.Root>
                <Stat.Label>{l.grid}</Stat.Label>
                <Stat.ValueText>
                  <RollingValue value={watts(r.grid_power_watts)} />
                </Stat.ValueText>
                <Stat.HelpText>
                  {r.grid_power_watts === null
                    ? l.noSensor
                    : r.grid_power_watts > 0
                      ? l.importing
                      : r.grid_power_watts < 0
                        ? l.exporting
                        : l.idle}
                </Stat.HelpText>
              </Stat.Root>
              <Stat.Root>
                <Stat.Label>{l.battery}</Stat.Label>
                <Stat.ValueText>
                  <RollingValue value={r.battery_soc_pct === null ? "—" : `${formatNumber(r.battery_soc_pct, 0)}%`} />
                </Stat.ValueText>
                {r.battery_stored_kwh !== null && r.battery_capacity_kwh != null && (
                  <Stat.HelpText>
                    {l.stored(formatNumber(r.battery_stored_kwh, 1), formatNumber(r.battery_capacity_kwh, 1))}
                  </Stat.HelpText>
                )}
                {r.battery_voltage_v !== null && <Stat.HelpText>{formatNumber(r.battery_voltage_v, 1)} V</Stat.HelpText>}
              </Stat.Root>
            </SimpleGrid>
            {(r.irradiance_wm2 !== null || r.panel_temp_c !== null || (r.strings?.length ?? 0) > 0) && (
              <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
                <Stat.Root>
                  <Stat.Label>{l.sunlight}</Stat.Label>
                  <Stat.ValueText>
                    <RollingValue value={r.irradiance_wm2 === null ? "—" : formatNumber(r.irradiance_wm2, 0)} />{" "}
                    <Stat.ValueUnit>W/m²</Stat.ValueUnit>
                  </Stat.ValueText>
                </Stat.Root>
                <Stat.Root>
                  <Stat.Label>{l.panelTemp}</Stat.Label>
                  <Stat.ValueText>
                    <RollingValue value={r.panel_temp_c === null ? "—" : `${formatNumber(r.panel_temp_c, 0)} °C`} />
                  </Stat.ValueText>
                </Stat.Root>
                {(r.strings ?? []).map((s) => (
                  <Stat.Root key={s.index}>
                    <Stat.Label>{l.string(s.index)}</Stat.Label>
                    <Stat.ValueText>
                      <RollingValue value={`${formatNumber(s.voltage_v, 0)} V`} />
                    </Stat.ValueText>
                    <Stat.HelpText>
                      {formatNumber(s.current_a, 2)} A · {watts(s.voltage_v * s.current_a)}
                    </Stat.HelpText>
                  </Stat.Root>
                ))}
              </SimpleGrid>
            )}
          </Card.Body>
        </Card.Root>
      ))}
    </Stack>
  )
}

