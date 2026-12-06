"use client"

import { useState } from "react"
import { Alert, Badge, Card, Heading, HStack, SimpleGrid, Skeleton, Stack, Stat, Table, Text } from "@chakra-ui/react"
import MonthlyBarChart from "../../../components/charts/MonthlyBarChart"
import FormAlert from "../../../components/ui/FormAlert"
import SegmentedControl from "../../../components/motion/SegmentedControl"
import { useProjectHealth } from "../../../hooks/api/useProjects"
import { errorMessage } from "../../../network/responses"
import type { HealthFinding, HealthReport, HealthStringReport, Project } from "../../../network/types"
import { formatNumber } from "../../../lib/solar"

const STATUS: Record<HealthReport["status"], { label: string; palette: string }> = {
  good: { label: "Healthy", palette: "green" },
  watch: { label: "Worth a look", palette: "orange" },
  problem: { label: "Problem found", palette: "red" },
  not_enough_data: { label: "Not enough data yet", palette: "gray" },
}

const STRING_STATUS: Record<HealthStringReport["status"], { label: string; palette: string }> = {
  ok: { label: "OK", palette: "green" },
  shaded: { label: "Shaded at times", palette: "orange" },
  weak: { label: "Weak", palette: "orange" },
  low_voltage: { label: "Low voltage", palette: "red" },
  dead: { label: "Not producing", palette: "red" },
}

const ALERT: Record<HealthFinding["severity"], "error" | "warning" | "info"> = {
  problem: "error",
  watch: "warning",
  info: "info",
}

const pct = (x: number) => `${formatNumber(x * 100, 0)}%`

function hours(hs?: number[]) {
  if (!hs || hs.length === 0) return "—"
  return hs.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")
}

function dayLabel(date: string) {
  const [y, m, d] = date.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short" })
}

/** Panel health from the monitoring board: performance, strings, inverter and what to do. */
export default function HealthSection({ project }: { project: Project }) {
  const [days, setDays] = useState(7)
  const health = useProjectHealth(project.id, days)
  const report = health.data

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <HStack justify="space-between" flexWrap="wrap" gap={3}>
          <HStack gap={3}>
            <Heading size="md">Panel health</Heading>
            {report && (
              <Badge colorPalette={STATUS[report.status].palette} size="lg">
                {STATUS[report.status].label}
              </Badge>
            )}
          </HStack>
          <SegmentedControl
            label="Period"
            value={days}
            onChange={setDays}
            options={[2, 7, 14].map((d) => ({ value: d, label: d === 2 ? "Yesterday & today" : `Last ${d} days` }))}
          />
        </HStack>
      </Card.Header>
      <Card.Body gap={5}>
        {health.isPending ? (
          <Skeleton h="40" />
        ) : health.error ? (
          <FormAlert status="error">{errorMessage(health.error)}</FormAlert>
        ) : report && report.days.length === 0 && report.strings.length === 0 ? (
          <Text color="app.muted">
            No readings in this period. With the monitoring board on the inverter, this checks every day that the
            panels deliver what the measured sunlight allows, compares the panel strings with each other, and tells
            you what to do about dust, shade or faults.
          </Text>
        ) : report ? (
          <div className="rb-reveal">
            <HealthDetails report={report} />
          </div>
        ) : null}
      </Card.Body>
    </Card.Root>
  )
}

function HealthDetails({ report }: { report: HealthReport }) {
  const perf = report.performance
  const okStrings = report.strings.filter((s) => s.status === "ok").length
  const findings = [...report.findings].sort(
    (a, b) => ["problem", "watch", "info"].indexOf(a.severity) - ["problem", "watch", "info"].indexOf(b.severity),
  )

  return (
    <Stack gap={5}>
      <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
        <Stat.Root>
          <Stat.Label>Performance</Stat.Label>
          <Stat.ValueText>{perf ? pct(perf.ratio) : "—"}</Stat.ValueText>
          <Stat.HelpText>
            {!perf
              ? "not rated yet"
              : perf.basis === "irradiance_sensor"
                ? `of rated output in the measured sunlight; healthy from ${pct(perf.good_from)}`
                : "of a typical day here (no sunlight sensor)"}
          </Stat.HelpText>
        </Stat.Root>
        <Stat.Root>
          <Stat.Label>Strings</Stat.Label>
          <Stat.ValueText>{report.strings.length ? `${okStrings} of ${report.strings.length} OK` : "—"}</Stat.ValueText>
          <Stat.HelpText>{report.strings.length ? "compared with each other" : "not measured"}</Stat.HelpText>
        </Stat.Root>
        <Stat.Root>
          <Stat.Label>Inverter efficiency</Stat.Label>
          <Stat.ValueText>{report.inverter ? pct(report.inverter.efficiency) : "—"}</Stat.ValueText>
          <Stat.HelpText>{report.inverter ? "normal is 94–98%" : "needs string readings"}</Stat.HelpText>
        </Stat.Root>
        <Stat.Root>
          <Stat.Label>Hottest panel</Stat.Label>
          <Stat.ValueText>{report.temperature ? `${formatNumber(report.temperature.max_c, 0)} °C` : "—"}</Stat.ValueText>
          <Stat.HelpText>
            {report.temperature ? `${formatNumber(report.temperature.heat_loss_pct, 1)}% lost to heat` : "no sensor"}
          </Stat.HelpText>
        </Stat.Root>
      </SimpleGrid>

      {findings.length > 0 ? (
        <Stack gap={3}>
          {findings.map((f) => (
            <Alert.Root key={f.code + f.title} status={ALERT[f.severity]} className="rb-reveal">
              <Alert.Indicator />
              <Alert.Content>
                <Alert.Title>{f.title}</Alert.Title>
                <Alert.Description>{f.detail}</Alert.Description>
              </Alert.Content>
            </Alert.Root>
          ))}
        </Stack>
      ) : (
        report.status === "good" && (
          <Text>Everything looks right: the panels deliver what the sunlight allows and the strings match.</Text>
        )
      )}

      {report.strings.length > 0 && (
        <Stack gap={2}>
          <Text fontWeight="semibold">Strings in good sunlight</Text>
          <Table.ScrollArea borderWidth="1px" rounded="md">
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>String</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Voltage</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Current</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Current vs others</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Voltage vs others</Table.ColumnHeader>
                  <Table.ColumnHeader>Status</Table.ColumnHeader>
                  <Table.ColumnHeader>Weak at</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {report.strings.map((s) => (
                  <Table.Row key={`${s.device_id}-${s.index}`}>
                    <Table.Cell>
                      {s.index}
                      {new Set(report.strings.map((x) => x.device_id)).size > 1 && s.device_name
                        ? ` · ${s.device_name}`
                        : ""}
                    </Table.Cell>
                    <Table.Cell textAlign="end">{formatNumber(s.voltage_v, 0)} V</Table.Cell>
                    <Table.Cell textAlign="end">{formatNumber(s.current_a, 2)} A</Table.Cell>
                    <Table.Cell textAlign="end">{pct(s.relative_current)}</Table.Cell>
                    <Table.Cell textAlign="end">{pct(s.relative_voltage)}</Table.Cell>
                    <Table.Cell>
                      <Badge colorPalette={STRING_STATUS[s.status].palette}>{STRING_STATUS[s.status].label}</Badge>
                    </Table.Cell>
                    <Table.Cell>{hours(s.weak_hours)}</Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        </Stack>
      )}

      {report.days.some((d) => d.ratio !== null) && perf && (
        <MonthlyBarChart
          title={
            perf.basis === "irradiance_sensor"
              ? "Daily performance (% of rated output in the measured sunlight)"
              : "Daily output (% of a typical day here)"
          }
          bars={report.days.map((d) => ({ month: d.date, value: d.ratio === null ? null : d.ratio * 100 }))}
          labelOf={dayLabel}
          formatValue={(v) => (v === null ? "no full day of readings" : `${formatNumber(v, 0)}%`)}
          color="var(--chakra-colors-chart-solar)"
          reference={{ value: perf.good_from * 100, label: `Healthy from ${pct(perf.good_from)}` }}
        />
      )}

      <Text fontSize="xs" color="app.muted">
        {perf?.basis === "irradiance_sensor"
          ? "Performance compares the energy the panels delivered with what their rating gives in the sunlight " +
            "the board's sensor measured, corrected for panel temperature, so cloudy days don't count against them. "
          : "Without a sunlight sensor, output is compared with the PVGIS typical day for the month, so weather " +
            "can look like a fault. "}
        Strings are compared at the same moments, which assumes they have the same panels and face the same way.
      </Text>
    </Stack>
  )
}
