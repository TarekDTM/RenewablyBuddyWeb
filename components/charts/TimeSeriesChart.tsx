"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Box, Button, HStack, Stack, Table, Text } from "@chakra-ui/react"
import { compact, linear, niceTicks } from "./scale"
import { useI18n } from "../../i18n/I18nProvider"

export interface Series {
  key: string
  label: string
  /** A CSS color, normally a chart token such as var(--chakra-colors-chart-solar). */
  color: string
}

export interface TimePoint {
  time: Date
  values: Record<string, number | null>
}

interface Props {
  title: string
  series: Series[]
  points: TimePoint[]
  unit: string
  /** Formats the time on the x axis and in the tooltip. */
  formatTime: (d: Date) => string
  height?: number
  /** Digits shown for values in the tooltip and table. */
  digits?: number
}

const MARGIN = { top: 12, right: 72, bottom: 28, left: 48 }

/**
 * Line chart over time with one shared y axis, a legend, direct labels at the
 * line ends, a crosshair tooltip, and a table view. Missing values break the
 * line rather than being drawn as zero.
 */
export default function TimeSeriesChart({ title, series, points, unit, formatTime, height = 260, digits = 0 }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(640)
  const [hover, setHover] = useState<number | null>(null)
  const [showTable, setShowTable] = useState(false)
  const { t, f } = useI18n()

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)))
    observer.observe(el)
    return () => observer.disconnect()
    // The chart box is re-created when switching back from the table view.
  }, [showTable])

  const fmt = (v: number | null | undefined) =>
    v === null || v === undefined ? "—" : `${f.number(v, digits)} ${unit}`

  const geometry = useMemo(() => {
    const innerW = width - MARGIN.left - MARGIN.right
    const innerH = height - MARGIN.top - MARGIN.bottom
    const values = points.flatMap((p) => series.map((s) => p.values[s.key])).filter((v): v is number => v !== null)
    const ticks = niceTicks(Math.min(0, ...values), Math.max(0, ...values))
    const y = linear([ticks[0], ticks[ticks.length - 1]], [innerH, 0])
    const t0 = points[0]?.time.getTime() ?? 0
    const t1 = points[points.length - 1]?.time.getTime() ?? 1
    const x = linear([t0, t1 === t0 ? t0 + 1 : t1], [0, innerW])

    const paths = series.map((s) => {
      let d = ""
      let penDown = false
      for (const p of points) {
        const v = p.values[s.key]
        if (v === null) {
          penDown = false
          continue
        }
        d += `${penDown ? "L" : "M"}${x(p.time.getTime()).toFixed(1)},${y(v).toFixed(1)}`
        penDown = true
      }
      return d
    })

    // Direct labels at each line's last value, nudged apart so they never overlap.
    const ends = series
      .map((s) => {
        for (let i = points.length - 1; i >= 0; i--) {
          const v = points[i].values[s.key]
          if (v !== null) return { s, y: y(v) }
        }
        return null
      })
      .filter((e): e is { s: Series; y: number } => e !== null)
      .sort((a, b) => a.y - b.y)
    for (let i = 1; i < ends.length; i++) {
      if (ends[i].y - ends[i - 1].y < 14) ends[i].y = ends[i - 1].y + 14
    }

    const xTickCount = Math.max(2, Math.min(6, Math.floor(innerW / 110)))
    const xTicks = points.length
      ? Array.from({ length: xTickCount }, (_, i) => new Date(t0 + ((t1 - t0) * i) / (xTickCount - 1)))
      : []

    return { innerW, innerH, ticks, y, x, paths, ends, xTicks }
  }, [points, series, width, height])

  const onPointerMove = (e: React.PointerEvent<SVGRectElement>) => {
    if (!points.length) return
    const rect = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - rect.left
    // Snap to the nearest point in time.
    let best = 0
    let bestDist = Infinity
    points.forEach((p, i) => {
      const dist = Math.abs(geometry.x(p.time.getTime()) - px)
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    })
    setHover(best)
  }

  const hovered = hover !== null ? points[hover] : null
  const hoverX = hovered ? geometry.x(hovered.time.getTime()) : 0

  return (
    <Stack gap={3}>
      <HStack justify="space-between" flexWrap="wrap" gap={2}>
        <Text fontWeight="semibold">{title}</Text>
        <HStack gap={4} flexWrap="wrap">
          {series.length > 1 &&
            series.map((s) => (
              <HStack key={s.key} gap={1.5}>
                <Box w={3} h="2px" bg={s.color} rounded="full" />
                <Text fontSize="xs" color="app.muted">
                  {s.label}
                </Text>
              </HStack>
            ))}
          <Button size="2xs" variant="ghost" onClick={() => setShowTable((v) => !v)}>
            {showTable ? t.common.showChart : t.common.showTable}
          </Button>
        </HStack>
      </HStack>

      {showTable ? (
        <Table.ScrollArea maxH={`${height}px`} borderWidth="1px" rounded="md">
          <Table.Root size="sm" stickyHeader>
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{t.power.time}</Table.ColumnHeader>
                {series.map((s) => (
                  <Table.ColumnHeader key={s.key} textAlign="end">
                    {s.label}
                  </Table.ColumnHeader>
                ))}
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {points.map((p) => (
                <Table.Row key={p.time.toISOString()}>
                  <Table.Cell>{formatTime(p.time)}</Table.Cell>
                  {series.map((s) => (
                    <Table.Cell key={s.key} textAlign="end">
                      {fmt(p.values[s.key])}
                    </Table.Cell>
                  ))}
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      ) : (
        <Box ref={wrapRef} position="relative" w="full" dir="ltr">
          <svg width={width} height={height} role="img" aria-label={t.common.chartLabel(title)}>
            <g transform={`translate(${MARGIN.left},${MARGIN.top})`}>
              {geometry.ticks.map((t) => (
                <g key={t}>
                  <line
                    x1={0}
                    x2={geometry.innerW}
                    y1={geometry.y(t)}
                    y2={geometry.y(t)}
                    stroke={t === 0 ? "var(--chakra-colors-chart-axis)" : "var(--chakra-colors-chart-gridline)"}
                    strokeWidth={1}
                  />
                  <text
                    x={-8}
                    y={geometry.y(t)}
                    dy="0.32em"
                    textAnchor="end"
                    fontSize={11}
                    fill="var(--chakra-colors-app-muted)"
                  >
                    {compact(t)}
                  </text>
                </g>
              ))}
              {geometry.xTicks.map((d, i) => (
                <text
                  key={i}
                  x={geometry.x(d.getTime())}
                  y={geometry.innerH + 18}
                  textAnchor={i === 0 ? "start" : i === geometry.xTicks.length - 1 ? "end" : "middle"}
                  fontSize={11}
                  fill="var(--chakra-colors-app-muted)"
                >
                  {formatTime(d)}
                </text>
              ))}
              {series.map((s, i) => (
                <path
                  key={s.key}
                  d={geometry.paths[i]}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  pathLength={1}
                  className="rb-line"
                />
              ))}
              {geometry.ends.map(({ s, y }) => (
                <text key={s.key} x={geometry.innerW + 8} y={y} dy="0.32em" fontSize={11} fill="var(--chakra-colors-app-foreground)">
                  {s.label}
                </text>
              ))}
              {hovered && (
                <g pointerEvents="none">
                  <line x1={hoverX} x2={hoverX} y1={0} y2={geometry.innerH} stroke="var(--chakra-colors-chart-axis)" />
                  {series.map((s) => {
                    const v = hovered.values[s.key]
                    return v === null ? null : (
                      <circle
                        key={s.key}
                        cx={hoverX}
                        cy={geometry.y(v)}
                        r={4}
                        fill={s.color}
                        stroke="var(--chakra-colors-app-surface)"
                        strokeWidth={2}
                        className="rb-dot"
                      />
                    )
                  })}
                </g>
              )}
              <rect
                width={geometry.innerW}
                height={geometry.innerH}
                fill="transparent"
                onPointerMove={onPointerMove}
                onPointerLeave={() => setHover(null)}
              />
            </g>
          </svg>
          {hovered && (
            <Box
              className="rb-tooltip"
              position="absolute"
              top={2}
              left={`${Math.min(MARGIN.left + hoverX + 12, width - 190)}px`}
              bg="app.surface"
              borderWidth="1px"
              borderColor="app.border"
              rounded="md"
              shadow="md"
              px={3}
              py={2}
              pointerEvents="none"
              minW="40"
            >
              <Text fontSize="xs" color="app.muted" mb={1}>
                {formatTime(hovered.time)}
              </Text>
              {series.map((s) => (
                <HStack key={s.key} justify="space-between" gap={4}>
                  <HStack gap={1.5}>
                    <Box w={2} h={2} rounded="full" bg={s.color} />
                    <Text fontSize="xs">{s.label}</Text>
                  </HStack>
                  <Text fontSize="xs" fontWeight="semibold">
                    {fmt(hovered.values[s.key])}
                  </Text>
                </HStack>
              ))}
            </Box>
          )}
        </Box>
      )}
    </Stack>
  )
}
