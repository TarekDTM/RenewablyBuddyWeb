"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Box, Button, HStack, Stack, Table, Text } from "@chakra-ui/react"
import { compact, linear, niceTicks } from "./scale"

export interface MonthBar {
  month: string // YYYY-MM
  value: number | null
}

interface Props {
  title: string
  bars: MonthBar[]
  formatValue: (v: number | null) => string
  color: string
  height?: number
  /** Month label; defaults to "Dec 26". */
  labelOf?: (month: string) => string
  /** A dashed horizontal line, e.g. the site's monthly use, named in a legend above the chart. */
  reference?: { value: number; label: string }
}

const MARGIN = { top: 12, right: 12, bottom: 28, left: 56 }
const RADIUS = 4

function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number)
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: "short", year: "2-digit" })
}

/** Bar path rounded only at the end away from the baseline. */
function barPath(x: number, w: number, y0: number, y1: number) {
  const up = y1 < y0
  const h = Math.abs(y1 - y0)
  const r = Math.min(RADIUS, h, w / 2)
  if (h === 0) return ""
  if (up) {
    return `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 + r}V${y0}Z`
  }
  return `M${x},${y0}V${y1 - r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 - r}V${y0}Z`
}

/** One bar per month; months without data show no bar and say so on hover. */
export default function MonthlyBarChart({
  title,
  bars,
  formatValue,
  color,
  height = 220,
  labelOf = monthLabel,
  reference,
}: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [hover, setHover] = useState<number | null>(null)
  const [showTable, setShowTable] = useState(false)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
    // The chart box is re-created when switching back from the table view.
  }, [showTable])

  const g = useMemo(() => {
    const innerW = width - MARGIN.left - MARGIN.right
    const innerH = height - MARGIN.top - MARGIN.bottom
    const values = bars.map((b) => b.value).filter((v): v is number => v !== null)
    if (reference) values.push(reference.value)
    const ticks = niceTicks(Math.min(0, ...values), Math.max(0, ...values))
    const y = linear([ticks[0], ticks[ticks.length - 1]], [innerH, 0])
    const slot = innerW / Math.max(bars.length, 1)
    const barW = Math.max(4, Math.min(48, slot - 2 - slot * 0.3))
    // A "Sep 26" label is about 40px wide; keep 16px between labels.
    const labelEvery = Math.max(1, Math.ceil(56 / slot))
    return { innerW, innerH, ticks, y, slot, barW, labelEvery }
  }, [bars, width, height, reference])

  const hovered = hover !== null ? bars[hover] : null

  return (
    <Stack gap={3}>
      <HStack justify="space-between" flexWrap="wrap" gap={2}>
        <Text fontWeight="semibold">{title}</Text>
        <HStack gap={4} flexWrap="wrap">
          {reference && !showTable && (
            <HStack gap={1.5}>
              <Box w={4} borderTopWidth="2px" borderTopStyle="dashed" borderColor="app.foreground" />
              <Text fontSize="xs" color="app.muted">
                {reference.label}
              </Text>
            </HStack>
          )}
          <Button size="2xs" variant="ghost" onClick={() => setShowTable((v) => !v)}>
            {showTable ? "Show chart" : "Show table"}
          </Button>
        </HStack>
      </HStack>
      {showTable ? (
        <Table.Root size="sm">
          <Table.Header>
            <Table.Row>
              <Table.ColumnHeader>Month</Table.ColumnHeader>
              <Table.ColumnHeader textAlign="end">{title}</Table.ColumnHeader>
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {bars.map((b) => (
              <Table.Row key={b.month}>
                <Table.Cell>{labelOf(b.month)}</Table.Cell>
                <Table.Cell textAlign="end">{formatValue(b.value)}</Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
          {reference && (
            <Table.Caption captionSide="bottom" textAlign="start" color="app.muted">
              {reference.label}
            </Table.Caption>
          )}
        </Table.Root>
      ) : (
        <Box ref={wrapRef} position="relative" w="full">
          <svg width={width} height={height} role="img" aria-label={`${title} chart. Use "Show table" for the values.`}>
            <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
              {g.ticks.map((t) => (
                <g key={t}>
                  <line
                    x1={0}
                    x2={g.innerW}
                    y1={g.y(t)}
                    y2={g.y(t)}
                    stroke={t === 0 ? "var(--chakra-colors-chart-axis)" : "var(--chakra-colors-chart-gridline)"}
                  />
                  <text x={-8} y={g.y(t)} dy="0.32em" textAnchor="end" fontSize={11} fill="var(--chakra-colors-app-muted)">
                    {compact(t)}
                  </text>
                </g>
              ))}
              {bars.map((b, i) => {
                const x = i * g.slot + (g.slot - g.barW) / 2
                return (
                  <g key={b.month}>
                    {b.value !== null && (
                      <path
                        d={barPath(x, g.barW, g.y(0), g.y(b.value))}
                        fill={color}
                        opacity={hover === null || hover === i ? 1 : 0.55}
                        className="rb-bar"
                        data-negative={b.value < 0 ? "" : undefined}
                        style={{ "--i": i } as React.CSSProperties}
                      />
                    )}
                    <text
                      x={x + g.barW / 2}
                      y={g.innerH + 18}
                      textAnchor="middle"
                      fontSize={11}
                      fill="var(--chakra-colors-app-muted)"
                    >
                      {i % g.labelEvery === 0 ? labelOf(b.month) : ""}
                    </text>
                    {/* Hit target: the whole column, larger than the bar. */}
                    <rect
                      x={i * g.slot}
                      y={0}
                      width={g.slot}
                      height={g.innerH}
                      fill="transparent"
                      tabIndex={0}
                      aria-label={`${labelOf(b.month)}: ${formatValue(b.value)}`}
                      onPointerEnter={() => setHover(i)}
                      onPointerLeave={() => setHover(null)}
                      onFocus={() => setHover(i)}
                      onBlur={() => setHover(null)}
                    />
                  </g>
                )
              })}
              {reference && (
                <g pointerEvents="none">
                  <line
                    x1={0}
                    x2={g.innerW}
                    y1={g.y(reference.value)}
                    y2={g.y(reference.value)}
                    stroke="var(--chakra-colors-app-foreground)"
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                  />
                </g>
              )}
            </g>
          </svg>
          {hovered && hover !== null && (
            <Box
              className="rb-tooltip"
              position="absolute"
              top={2}
              left={`${Math.min(MARGIN.left + hover * g.slot + g.slot / 2 + 8, width - 170)}px`}
              bg="app.surface"
              borderWidth="1px"
              borderColor="app.border"
              rounded="md"
              shadow="md"
              px={3}
              py={2}
              pointerEvents="none"
            >
              <Text fontSize="sm" fontWeight="semibold">
                {hovered.value === null ? "No data" : formatValue(hovered.value)}
              </Text>
              <Text fontSize="xs" color="app.muted">
                {labelOf(hovered.month)}
              </Text>
            </Box>
          )}
        </Box>
      )}
    </Stack>
  )
}
