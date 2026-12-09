"use client"

import { useState } from "react"
import { Alert, Badge, Card, Heading, HStack, SimpleGrid, Skeleton, Stack, Stat, Table, Text } from "@chakra-ui/react"
import MonthlyBarChart from "@/components/charts/MonthlyBarChart"
import FormAlert from "@/components/ui/FormAlert"
import SegmentedControl from "@/components/motion/SegmentedControl"
import { useProjectHealth } from "@/hooks/api/useProjects"
import { errorMessage } from "@/network/responses"
import type { HealthFinding, HealthReport, HealthStringReport, Project } from "@/network/types"
import { useI18n } from "@/i18n/I18nProvider"
import type { Dictionary } from "@/i18n/dictionaries/en"
import type { Formatters } from "@/i18n/format"

const STATUS_PALETTE: Record<HealthReport["status"], string> = {
  good: "green",
  watch: "orange",
  problem: "red",
  not_enough_data: "gray",
}

const STRING_PALETTE: Record<HealthStringReport["status"], string> = {
  ok: "green",
  shaded: "orange",
  weak: "orange",
  low_voltage: "red",
  dead: "red",
}

const ALERT: Record<HealthFinding["severity"], "error" | "warning" | "info"> = {
  problem: "error",
  watch: "warning",
  info: "info",
}

function hours(hs?: number[]) {
  if (!hs || hs.length === 0) return "—"
  return hs.map((h) => `${String(h).padStart(2, "0")}:00`).join(", ")
}

/**
 * A finding in the page's language. The API sends the figures in `params`;
 * a code this app doesn't know, or an older API without params, falls back
 * to the API's English text.
 */
function findingText(finding: HealthFinding, t: Dictionary, f: Formatters): { title: string; detail: string } {
  const text = t.health.findings[finding.code]
  if (!text || (text.length > 0 && !finding.params)) return { title: finding.title, detail: finding.detail }
  return text(finding.params ?? {}, f)
}

/** Panel health from the monitoring board: performance, strings, inverter and what to do. */
export default function HealthSection({ project }: { project: Project }) {
  const [days, setDays] = useState(7)
  const health = useProjectHealth(project.id, days)
  const report = health.data
  const { t } = useI18n()
  const h = t.health

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <HStack justify="space-between" flexWrap="wrap" gap={3}>
          <HStack gap={3}>
            <Heading size="md">{h.title}</Heading>
            {report && (
              <Badge colorPalette={STATUS_PALETTE[report.status]} size="lg">
                {h.status[report.status]}
              </Badge>
            )}
          </HStack>
          <SegmentedControl
            label={h.period}
            value={days}
            onChange={setDays}
            options={[2, 7, 14].map((d) => ({ value: d, label: d === 2 ? h.yesterdayToday : h.lastDays(d) }))}
          />
        </HStack>
      </Card.Header>
      <Card.Body gap={5}>
        {health.isPending ? (
          <Skeleton h="40" />
        ) : health.error ? (
          <FormAlert status="error">{errorMessage(health.error, t)}</FormAlert>
        ) : report && report.days.length === 0 && report.strings.length === 0 ? (
          <Text color="app.muted">{h.noReadings}</Text>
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
  const { t, f } = useI18n()
  const h = t.health
  const pct = f.pct
  const formatNumber = f.number
  const okStrings = report.strings.filter((s) => s.status === "ok").length
  const findings = [...report.findings].sort(
    (a, b) => ["problem", "watch", "info"].indexOf(a.severity) - ["problem", "watch", "info"].indexOf(b.severity),
  )

  return (
    <Stack gap={5}>
      <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
        <Stat.Root>
          <Stat.Label>{h.performance}</Stat.Label>
          <Stat.ValueText>{perf ? pct(perf.ratio) : "—"}</Stat.ValueText>
          <Stat.HelpText>
            {!perf
              ? h.notRated
              : perf.basis === "irradiance_sensor"
                ? h.ofRated(pct(perf.good_from))
                : h.ofTypical}
          </Stat.HelpText>
        </Stat.Root>
        <Stat.Root>
          <Stat.Label>{h.strings}</Stat.Label>
          <Stat.ValueText>{report.strings.length ? h.okOf(okStrings, report.strings.length) : "—"}</Stat.ValueText>
          <Stat.HelpText>{report.strings.length ? h.compared : h.notMeasured}</Stat.HelpText>
        </Stat.Root>
        <Stat.Root>
          <Stat.Label>{h.inverter}</Stat.Label>
          <Stat.ValueText>{report.inverter ? pct(report.inverter.efficiency) : "—"}</Stat.ValueText>
          <Stat.HelpText>{report.inverter ? h.inverterNormal : h.needsStrings}</Stat.HelpText>
        </Stat.Root>
        <Stat.Root>
          <Stat.Label>{h.hottest}</Stat.Label>
          <Stat.ValueText>{report.temperature ? `${formatNumber(report.temperature.max_c, 0)} °C` : "—"}</Stat.ValueText>
          <Stat.HelpText>
            {report.temperature ? h.heatLoss(formatNumber(report.temperature.heat_loss_pct, 1)) : h.noSensor}
          </Stat.HelpText>
        </Stat.Root>
      </SimpleGrid>

      {findings.length > 0 ? (
        <Stack gap={3}>
          {findings.map((finding) => {
            const text = findingText(finding, t, f)
            return (
              <Alert.Root key={finding.code + finding.title} status={ALERT[finding.severity]} className="rb-reveal">
                <Alert.Indicator />
                <Alert.Content>
                  <Alert.Title>{text.title}</Alert.Title>
                  <Alert.Description>{text.detail}</Alert.Description>
                </Alert.Content>
              </Alert.Root>
            )
          })}
        </Stack>
      ) : (
        report.status === "good" && (
          <Text>{h.allGood}</Text>
        )
      )}

      {report.strings.length > 0 && (
        <Stack gap={2}>
          <Text fontWeight="semibold">{h.stringsTitle}</Text>
          <Table.ScrollArea borderWidth="1px" rounded="md">
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>{h.colString}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{h.colVoltage}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{h.colCurrent}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{h.colCurrentVs}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{h.colVoltageVs}</Table.ColumnHeader>
                  <Table.ColumnHeader>{h.colStatus}</Table.ColumnHeader>
                  <Table.ColumnHeader>{h.colWeakAt}</Table.ColumnHeader>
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
                      <Badge colorPalette={STRING_PALETTE[s.status]}>{h.stringStatus[s.status]}</Badge>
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
              ? h.dailySensor
              : h.dailyTypical
          }
          bars={report.days.map((d) => ({ month: d.date, value: d.ratio === null ? null : d.ratio * 100 }))}
          labelOf={f.dayMonth}
          formatValue={(v) => (v === null ? h.noFullDay : `${formatNumber(v, 0)}%`)}
          color="var(--chakra-colors-chart-solar)"
          reference={{ value: perf.good_from * 100, label: h.healthyFrom(pct(perf.good_from)) }}
        />
      )}

      <Text fontSize="xs" color="app.muted">
        {perf?.basis === "irradiance_sensor"
          ? h.explainSensor
          : h.explainTypical}
        {h.explainStrings}
      </Text>
    </Stack>
  )
}
