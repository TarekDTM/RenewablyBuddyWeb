"use client"

import { useState } from "react"
import { Badge, Box, Button, Card, Flex, HStack, IconButton, Input, SimpleGrid, Stack, Stat, Table, Text } from "@chakra-ui/react"
import { LuMinus, LuPlus, LuTrash2 } from "react-icons/lu"

import { APPLIANCES, CATEGORIES, dailyKWh, peakWatts } from "./appliances"
import type { LoadCalculatorProps, SelectedLoad } from "./types"
import { DAYS_PER_MONTH, PEAK_SUN_HOURS, PERFORMANCE_RATIO, suggestedSystemKWp } from "../../../lib/solar"
import { useI18n } from "../../../i18n/I18nProvider"

function clampNumber(raw: string, min: number, max: number): number {
  const n = Number(raw)
  if (!Number.isFinite(n)) return min
  return Math.min(max, Math.max(min, n))
}

/** Pick appliances, adjust how many and how long they run, and see the daily load. */
export default function LoadCalculator({ value, onChange, estimate }: LoadCalculatorProps) {
  const [category, setCategory] = useState(CATEGORIES[0])
  const { t, f } = useI18n()
  const lc = t.loadCalculator
  const nameOf = (id: string, fallback: string) => t.appliances.names[id] ?? fallback

  const add = (id: string) => {
    const existing = value.find((l) => l.id === id)
    if (existing) {
      onChange(value.map((l) => (l.id === id ? { ...l, count: l.count + 1 } : l)))
      return
    }
    const appliance = APPLIANCES.find((a) => a.id === id)
    if (!appliance) return
    onChange([...value, { id, name: appliance.name, watts: appliance.watts, hours: appliance.hours, count: 1 }])
  }
  const update = (id: string, patch: Partial<SelectedLoad>) =>
    onChange(value.map((l) => (l.id === id ? { ...l, ...patch } : l)))
  const remove = (id: string) => onChange(value.filter((l) => l.id !== id))

  const daily = dailyKWh(value)
  const countOf = (id: string) => value.find((l) => l.id === id)?.count ?? 0

  return (
    <Stack gap={6}>
      <HStack gap={2} flexWrap="wrap" role="tablist" aria-label={lc.categories}>
        {CATEGORIES.map((c) => (
          <Button
            key={c}
            size="sm"
            role="tab"
            aria-selected={c === category}
            variant={c === category ? "solid" : "outline"}
            colorPalette="brand"
            rounded="full"
            onClick={() => setCategory(c)}
          >
            {t.appliances.categories[c]}
          </Button>
        ))}
      </HStack>

      <SimpleGrid columns={{ base: 2, md: 3, lg: 4 }} gap={3}>
        {APPLIANCES.filter((a) => a.category === category).map((a) => (
          <Box
            as="button"
            key={a.id}
            onClick={() => add(a.id)}
            textAlign="start"
            p={3}
            rounded="lg"
            borderWidth="1px"
            borderColor={countOf(a.id) > 0 ? "brand.500" : "app.border"}
            bg={countOf(a.id) > 0 ? "brand.50" : "app.surface"}
            _hover={{ borderColor: "brand.500" }}
            aria-label={lc.add(nameOf(a.id, a.name))}
          >
            <Flex justify="space-between" align="start" gap={2}>
              <Text fontWeight="medium" fontSize="sm">
                {nameOf(a.id, a.name)}
              </Text>
              {countOf(a.id) > 0 && <Badge colorPalette="brand">×{countOf(a.id)}</Badge>}
            </Flex>
            <Text fontSize="xs" color="app.muted" mt={1}>
              {lc.typical(f.number(a.watts, 0), f.number(a.hours, 2))}
            </Text>
          </Box>
        ))}
      </SimpleGrid>

      {value.length > 0 && (
        <Table.ScrollArea borderWidth="1px" rounded="lg">
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{lc.appliance}</Table.ColumnHeader>
                <Table.ColumnHeader>{lc.howMany}</Table.ColumnHeader>
                <Table.ColumnHeader>{lc.watts}</Table.ColumnHeader>
                <Table.ColumnHeader>{lc.hoursPerDay}</Table.ColumnHeader>
                <Table.ColumnHeader textAlign="end">{lc.kwhPerDay}</Table.ColumnHeader>
                <Table.ColumnHeader />
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {value.map((l) => {
                const name = nameOf(l.id, l.name)
                return (
                <Table.Row key={l.id}>
                  <Table.Cell fontWeight="medium">{name}</Table.Cell>
                  <Table.Cell>
                    <HStack gap={1}>
                      <IconButton
                        size="xs"
                        variant="outline"
                        aria-label={lc.fewer(name)}
                        onClick={() => (l.count > 1 ? update(l.id, { count: l.count - 1 }) : remove(l.id))}
                      >
                        <LuMinus />
                      </IconButton>
                      <Text minW={6} textAlign="center">
                        {l.count}
                      </Text>
                      <IconButton
                        size="xs"
                        variant="outline"
                        aria-label={lc.more(name)}
                        onClick={() => update(l.id, { count: Math.min(l.count + 1, 999) })}
                      >
                        <LuPlus />
                      </IconButton>
                    </HStack>
                  </Table.Cell>
                  <Table.Cell>
                    <Input
                      size="xs"
                      w="20"
                      type="number"
                      min={0}
                      max={100000}
                      value={l.watts}
                      aria-label={lc.wattsOf(name)}
                      onChange={(e) => update(l.id, { watts: clampNumber(e.target.value, 0, 100000) })}
                    />
                  </Table.Cell>
                  <Table.Cell>
                    <Input
                      size="xs"
                      w="16"
                      type="number"
                      min={0}
                      max={24}
                      step={0.25}
                      value={l.hours}
                      aria-label={lc.hoursOf(name)}
                      onChange={(e) => update(l.id, { hours: clampNumber(e.target.value, 0, 24) })}
                    />
                  </Table.Cell>
                  <Table.Cell textAlign="end">{f.number((l.count * l.watts * l.hours) / 1000, 2)}</Table.Cell>
                  <Table.Cell textAlign="end">
                    <IconButton size="xs" variant="ghost" aria-label={lc.remove(name)} onClick={() => remove(l.id)}>
                      <LuTrash2 />
                    </IconButton>
                  </Table.Cell>
                </Table.Row>
                )
              })}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
      )}

      <Card.Root variant="subtle">
        <Card.Body>
          <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
            <Stat.Root>
              <Stat.Label>{lc.dailyUse}</Stat.Label>
              <Stat.ValueText>
                {f.number(daily, 2)} <Stat.ValueUnit>kWh</Stat.ValueUnit>
              </Stat.ValueText>
            </Stat.Root>
            <Stat.Root>
              <Stat.Label>{lc.monthlyUse}</Stat.Label>
              <Stat.ValueText>
                {f.number(daily * DAYS_PER_MONTH, 0)} <Stat.ValueUnit>kWh</Stat.ValueUnit>
              </Stat.ValueText>
            </Stat.Root>
            <Stat.Root>
              <Stat.Label>{lc.peak}</Stat.Label>
              <Stat.ValueText>
                {f.number(peakWatts(value) / 1000, 1)} <Stat.ValueUnit>kW</Stat.ValueUnit>
              </Stat.ValueText>
            </Stat.Root>
            <Stat.Root>
              <Stat.Label>{lc.suggested}</Stat.Label>
              <Stat.ValueText>
                {f.number(suggestedSystemKWp(daily, estimate), 1)} <Stat.ValueUnit>kWp</Stat.ValueUnit>
              </Stat.ValueText>
            </Stat.Root>
          </SimpleGrid>
          <Text fontSize="xs" color="app.muted" mt={4}>
            {estimate
              ? lc.basisLocal(estimate.source, f.number(estimate.daily_kwh_per_kwp, 2))
              : lc.basisFallback(PEAK_SUN_HOURS, Math.round(PERFORMANCE_RATIO * 100))}
            {lc.confirm}
          </Text>
        </Card.Body>
      </Card.Root>
    </Stack>
  )
}
