"use client"

import { Link as NextLink } from "@/i18n/navigation"
import { useI18n } from "@/i18n/I18nProvider"
import { currencyLabel } from "@/i18n/format"
import { useState, ViewTransition } from "react"
import { LuChevronLeft } from "react-icons/lu"
import { BACK } from "@/components/motion/PageTransition"
import { Badge, Box, Button, Card, Flex, Heading, HStack, Skeleton, Stack, Text } from "@chakra-ui/react"

import FormAlert from "@/components/ui/FormAlert"
import { useProject, useSolarEstimate, useTariffSchemes } from "@/hooks/api/useProjects"
import { ApiError, errorMessage } from "@/network/responses"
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
  const { t, locale } = useI18n()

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
        <FormAlert status="error">{notFound ? t.project.notFound : errorMessage(project.error, t)}</FormAlert>
        <Button asChild variant="outline">
          <NextLink href="/dashboard" transitionTypes={BACK}>
            {t.project.backToProjects}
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
            <LuChevronLeft className="rb-flip-rtl" /> {t.project.projects}
          </NextLink>
        </Button>
      <Flex justify="space-between" align="start" gap={4} flexWrap="wrap">
        <Stack gap={1}>
          <HStack gap={3}>
            <ViewTransition name={`project-title-${p.id}`} share="morph" default="none">
              <Heading size="2xl">{p.title}</Heading>
            </ViewTransition>
            <Badge colorPalette="brand">{p.site_type === "farm" ? t.common.farm : t.common.home}</Badge>
          </HStack>
          <Text color="app.muted" fontSize="sm">
            {scheme
              ? t.project.tariff(scheme.title)
              : p.flat_electricity_rate !== null
                ? t.project.flatRate(p.flat_electricity_rate, currencyLabel(currency, locale))
                : ""}
            {p.latitude !== null && p.longitude !== null && ` · ${p.latitude.toFixed(3)}, ${p.longitude.toFixed(3)}`}
          </Text>
        </Stack>
        <Button variant="outline" onClick={() => setEditing((v) => !v)}>
          {editing ? t.project.closeEditor : t.project.edit}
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
