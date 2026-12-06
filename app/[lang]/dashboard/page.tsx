"use client"

import { Link as NextLink } from "@/i18n/navigation"
import { useI18n } from "@/i18n/I18nProvider"
import { currencyLabel } from "@/i18n/format"
import { ViewTransition } from "react"
import { FORWARD } from "@/components/motion/PageTransition"
import { Badge, Button, Card, EmptyState, Flex, Heading, HStack, SimpleGrid, Skeleton, Stack, Text } from "@chakra-ui/react"
import { LuPlus, LuSun } from "react-icons/lu"

import RequireAuth from "@/components/auth/RequireAuth"
import FormAlert from "@/components/ui/FormAlert"
import { useProjects, useTariffSchemes } from "@/hooks/api/useProjects"
import { errorMessage } from "@/network/responses"
import type { User } from "@/network/types"

export default function DashboardPage() {
  return <RequireAuth>{(user) => <Dashboard user={user} />}</RequireAuth>
}

function Dashboard({ user }: { user: User }) {
  const projects = useProjects()
  const schemes = useTariffSchemes()
  const firstName = user.name.split(" ")[0]
  const { t, f, locale } = useI18n()

  const currencyOf = (schemeId: number | null) =>
    (schemeId !== null && schemes.data?.find((s) => s.id === schemeId)?.currency) || "EGP"

  return (
    <Stack gap={8}>
      <Flex justify="space-between" align="end" gap={4} flexWrap="wrap">
        <Stack gap={1}>
          <Heading size="2xl">{t.dashboard.hi(firstName)}</Heading>
          <Text color="app.muted">{t.dashboard.subtitle}</Text>
        </Stack>
        <Button asChild colorPalette="brand">
          <NextLink href="/onboarding" transitionTypes={FORWARD}>
            <LuPlus /> {t.dashboard.newProject}
          </NextLink>
        </Button>
      </Flex>

      <FormAlert status="error">{projects.error ? errorMessage(projects.error, t) : undefined}</FormAlert>

      {projects.isPending ? (
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} h="36" rounded="lg" />
          ))}
        </SimpleGrid>
      ) : projects.data && projects.data.data.length === 0 ? (
        <EmptyState.Root borderWidth="1px" rounded="xl" bg="app.surface">
          <EmptyState.Content>
            <EmptyState.Indicator color="brand.600">
              <LuSun />
            </EmptyState.Indicator>
            <EmptyState.Title>{t.dashboard.emptyTitle}</EmptyState.Title>
            <EmptyState.Description>{t.dashboard.emptyBody}</EmptyState.Description>
            <Button asChild colorPalette="brand">
              <NextLink href="/onboarding" transitionTypes={FORWARD}>
                {t.dashboard.createFirst}
              </NextLink>
            </Button>
          </EmptyState.Content>
        </EmptyState.Root>
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4} className="rb-stagger">
          {projects.data?.data.map((p) => (
            <Card.Root
              asChild
              key={p.id}
              variant="outline"
              className="rb-pressable"
              _hover={{ borderColor: "brand.500", shadow: "md" }}
            >
              <NextLink href={`/projects/${p.id}`} transitionTypes={FORWARD}>
                <Card.Body gap={3}>
                  <HStack justify="space-between" align="start">
                    <ViewTransition name={`project-title-${p.id}`} share="morph" default="none">
                      <Card.Title>{p.title}</Card.Title>
                    </ViewTransition>
                    <Badge colorPalette="brand" variant="subtle">
                      {p.site_type === "farm" ? t.common.farm : t.common.home}
                    </Badge>
                  </HStack>
                  <Text color="app.muted" fontSize="sm">
                    {t.dashboard.monthlyBill(f.money(p.monthly_bill, currencyOf(p.tariff_scheme_id)))}
                  </Text>
                  <Text color="app.muted" fontSize="sm">
                    {p.tariff_scheme_id !== null
                      ? t.dashboard.tieredTariff
                      : t.dashboard.flatRate(`${p.flat_electricity_rate} ${currencyLabel(currencyOf(null), locale)}`)}
                  </Text>
                </Card.Body>
              </NextLink>
            </Card.Root>
          ))}
        </SimpleGrid>
      )}
    </Stack>
  )
}
