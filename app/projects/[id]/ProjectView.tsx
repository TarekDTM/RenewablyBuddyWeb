"use client"

import NextLink from "next/link"
import { useState, ViewTransition } from "react"
import { LuChevronLeft } from "react-icons/lu"
import { BACK } from "../../../components/motion/PageTransition"
import { Badge, Box, Button, Card, Flex, Heading, HStack, Skeleton, Stack, Text } from "@chakra-ui/react"

import FormAlert from "../../../components/ui/FormAlert"
import { useProject, useSolarEstimate, useTariffSchemes } from "../../../hooks/api/useProjects"
import { ApiError, errorMessage } from "../../../network/responses"
import PlanCard from "./PlanCard"
import LiveStatus from "./LiveStatus"
import PowerCharts from "./PowerCharts"
import SavingsSection from "./SavingsSection"
import HealthSection from "./HealthSection"
import DevicesSection from "./DevicesSection"
import EditProject from "./EditProject"

export default function ProjectView({ id }: { id: number }) {
  const project = useProject(id)
  const schemes = useTariffSchemes()
  const estimate = useSolarEstimate(project.data?.latitude ?? null, project.data?.longitude ?? null)
  const [editing, setEditing] = useState(false)

  if (project.isPending) {
    return (
      <Stack gap={4}>
        <Skeleton h="10" w="60" />
        <Skeleton h="40" />
        <Skeleton h="64" />
      </Stack>
    )
  }
  if (project.error) {
    const notFound = project.error instanceof ApiError && project.error.status === 404
    return (
      <Stack gap={4} align="start">
        <FormAlert status="error">{notFound ? "This project doesn't exist." : errorMessage(project.error)}</FormAlert>
        <Button asChild variant="outline">
          <NextLink href="/dashboard" transitionTypes={BACK}>
            Back to projects
          </NextLink>
        </Button>
      </Stack>
    )
  }

  const p = project.data
  const scheme = p.tariff_scheme_id !== null ? schemes.data?.find((s) => s.id === p.tariff_scheme_id) : undefined
  const currency = scheme?.currency ?? "EGP"

  return (
    <Stack gap={8}>
      <Stack gap={2}>
        <Button asChild variant="ghost" size="sm" alignSelf="start" ms={-3} colorPalette="brand">
          <NextLink href="/dashboard" transitionTypes={BACK}>
            <LuChevronLeft /> Projects
          </NextLink>
        </Button>
      <Flex justify="space-between" align="start" gap={4} flexWrap="wrap">
        <Stack gap={1}>
          <HStack gap={3}>
            <ViewTransition name={`project-title-${p.id}`} share="morph" default="none">
              <Heading size="2xl">{p.title}</Heading>
            </ViewTransition>
            <Badge colorPalette="brand">{p.site_type === "farm" ? "Farm" : "Home"}</Badge>
          </HStack>
          <Text color="app.muted" fontSize="sm">
            {scheme ? `Tariff: ${scheme.title}` : p.flat_electricity_rate !== null ? `Flat rate: ${p.flat_electricity_rate} ${currency} per kWh` : ""}
            {p.latitude !== null && p.longitude !== null && ` · ${p.latitude.toFixed(3)}, ${p.longitude.toFixed(3)}`}
          </Text>
        </Stack>
        <Button variant="outline" onClick={() => setEditing((v) => !v)}>
          {editing ? "Close editor" : "Edit project"}
        </Button>
      </Flex>
      </Stack>

      {editing && (
        <Card.Root variant="outline" className="rb-reveal">
          <Card.Body>
            <EditProject project={p} schemes={schemes.data ?? []} onDone={() => setEditing(false)} />
          </Card.Body>
        </Card.Root>
      )}

      <Stack gap={8} className="rb-stagger">
        <PlanCard project={p} scheme={scheme} currency={currency} estimate={estimate} />
        <LiveStatus projectId={p.id} />
        <Box>
          <PowerCharts projectId={p.id} />
        </Box>
        <HealthSection project={p} />
        <SavingsSection project={p} estimate={estimate.data} />
        <DevicesSection projectId={p.id} />
      </Stack>
    </Stack>
  )
}
