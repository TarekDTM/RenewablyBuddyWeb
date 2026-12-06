"use client"

import { Card, Heading, HStack, SimpleGrid, Stack, Stat, Text } from "@chakra-ui/react"
import { useLatestTelemetry } from "../../../hooks/api/useProjects"
import { errorMessage } from "../../../network/responses"
import { formatNumber } from "../../../lib/solar"
import FormAlert from "../../../components/ui/FormAlert"
import RollingValue from "../../../components/motion/RollingValue"

function ago(iso: string) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000)
  if (minutes < 1) return "just now"
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 48) return `${hours} h ago`
  return `${Math.round(hours / 24)} days ago`
}

function watts(v: number | null) {
  if (v === null) return "—"
  return Math.abs(v) >= 1000 ? `${formatNumber(v / 1000, 2)} kW` : `${formatNumber(v, 0)} W`
}

/** The newest reading from each device. */
export default function LiveStatus({ projectId }: { projectId: number }) {
  const latest = useLatestTelemetry(projectId)

  if (latest.error) return <FormAlert status="error">{errorMessage(latest.error)}</FormAlert>
  if (!latest.data || latest.data.length === 0) return null

  return (
    <Stack>
      <Heading size="md">Right now</Heading>
      {latest.data.map((r) => (
        <Card.Root key={r.device_id} variant="subtle">
          <Card.Body gap={3}>
            <HStack justify="space-between">
              <Text fontWeight="medium">{r.device_name ?? `Device ${r.device_id}`}</Text>
              <Text fontSize="sm" color="app.muted">
                Reported {ago(r.recorded_at)}
              </Text>
            </HStack>
            <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
              <Stat.Root>
                <Stat.Label>Solar</Stat.Label>
                <Stat.ValueText>
                  <RollingValue value={watts(r.pv_power_watts)} />
                </Stat.ValueText>
              </Stat.Root>
              <Stat.Root>
                <Stat.Label>Load</Stat.Label>
                <Stat.ValueText>
                  <RollingValue value={watts(r.load_power_watts)} />
                </Stat.ValueText>
              </Stat.Root>
              <Stat.Root>
                <Stat.Label>Grid</Stat.Label>
                <Stat.ValueText>
                  <RollingValue value={watts(r.grid_power_watts)} />
                </Stat.ValueText>
                <Stat.HelpText>
                  {r.grid_power_watts === null
                    ? "no sensor"
                    : r.grid_power_watts > 0
                      ? "importing"
                      : r.grid_power_watts < 0
                        ? "exporting"
                        : "idle"}
                </Stat.HelpText>
              </Stat.Root>
              <Stat.Root>
                <Stat.Label>Battery</Stat.Label>
                <Stat.ValueText>
                  <RollingValue value={r.battery_soc_pct === null ? "—" : `${formatNumber(r.battery_soc_pct, 0)}%`} />
                </Stat.ValueText>
                {r.battery_voltage_v !== null && <Stat.HelpText>{formatNumber(r.battery_voltage_v, 1)} V</Stat.HelpText>}
              </Stat.Root>
            </SimpleGrid>
            {(r.irradiance_wm2 !== null || r.panel_temp_c !== null || (r.strings?.length ?? 0) > 0) && (
              <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
                <Stat.Root>
                  <Stat.Label>Sunlight on panels</Stat.Label>
                  <Stat.ValueText>
                    <RollingValue value={r.irradiance_wm2 === null ? "—" : formatNumber(r.irradiance_wm2, 0)} />{" "}
                    <Stat.ValueUnit>W/m²</Stat.ValueUnit>
                  </Stat.ValueText>
                </Stat.Root>
                <Stat.Root>
                  <Stat.Label>Panel temperature</Stat.Label>
                  <Stat.ValueText>
                    <RollingValue value={r.panel_temp_c === null ? "—" : `${formatNumber(r.panel_temp_c, 0)} °C`} />
                  </Stat.ValueText>
                </Stat.Root>
                {(r.strings ?? []).map((s) => (
                  <Stat.Root key={s.index}>
                    <Stat.Label>String {s.index}</Stat.Label>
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

