"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "@/i18n/navigation"
import { useI18n } from "@/i18n/I18nProvider"
import { Button, Field, Flex, HStack, Input, NativeSelect, SimpleGrid, Stack, Text } from "@chakra-ui/react"

import FormAlert from "@/components/ui/FormAlert"
import { useDeleteProject, useUpdateProject } from "@/hooks/api/useProjects"
import { ApiError, errorMessage } from "@/network/responses"
import type { Project, SiteType, TariffScheme } from "@/network/types"
import { schemeHasRates } from "@/lib/solar"

export default function EditProject({
  project,
  schemes,
  onDone,
}: {
  project: Project
  schemes: TariffScheme[]
  onDone: () => void
}) {
  const router = useRouter()
  const update = useUpdateProject(project.id)
  const remove = useDeleteProject()
  const { t } = useI18n()
  const e = t.edit

  const [title, setTitle] = useState(project.title)
  const [siteType, setSiteType] = useState<SiteType>(project.site_type)
  const [bill, setBill] = useState(project.monthly_bill)
  const [tariffChoice, setTariffChoice] = useState(project.tariff_scheme_id !== null ? String(project.tariff_scheme_id) : "flat")
  const [flatRate, setFlatRate] = useState(project.flat_electricity_rate ?? "")
  const [dailyLoad, setDailyLoad] = useState(project.daily_load_kwh ?? "")
  const [systemKWp, setSystemKWp] = useState(project.system_kwp ?? "")
  const [lat, setLat] = useState(project.latitude !== null ? String(project.latitude) : "")
  const [lng, setLng] = useState(project.longitude !== null ? String(project.longitude) : "")
  const [confirmDelete, setConfirmDelete] = useState(false)

  const locationProblem =
    (lat.trim() === "") !== (lng.trim() === "") ? e.bothCoords : undefined

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (locationProblem) return
    const scheme = tariffChoice === "flat" ? null : Number(tariffChoice)
    update.mutate(
      {
        title: title.trim(),
        site_type: siteType,
        monthly_bill: String(bill).trim(),
        tariff_scheme_id: scheme,
        flat_electricity_rate: scheme === null ? String(flatRate).trim() || null : null,
        daily_load_kwh: String(dailyLoad).trim() === "" ? null : String(dailyLoad).trim(),
        system_kwp: String(systemKWp).trim() === "" ? null : String(systemKWp).trim(),
        latitude: lat.trim() === "" ? null : Number(lat),
        longitude: lng.trim() === "" ? null : Number(lng),
        // Fail with 409 rather than overwrite a change made elsewhere.
        version: project.version,
      },
      { onSuccess: onDone },
    )
  }

  const updateError =
    update.error instanceof ApiError && update.error.status === 409
      ? e.conflict
      : update.error
        ? errorMessage(update.error, t)
        : undefined

  return (
    <form method="post" onSubmit={submit}>
      <Stack gap={5}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Field.Root>
            <Field.Label>{t.common.name}</Field.Label>
            <Input value={title} maxLength={255} onChange={(e) => setTitle(e.target.value)} />
          </Field.Root>
          <Field.Root>
            <Field.Label>{e.site}</Field.Label>
            <NativeSelect.Root>
              <NativeSelect.Field value={siteType} onChange={(e) => setSiteType(e.target.value as SiteType)}>
                <option value="residential">{t.common.home}</option>
                <option value="farm">{t.common.farm}</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Field.Root>
          <Field.Root>
            <Field.Label>{e.monthlyBill}</Field.Label>
            <Input type="number" min={0} step="0.01" value={bill} onChange={(ev) => setBill(ev.target.value)} />
          </Field.Root>
          <Field.Root>
            <Field.Label>{e.dailyUse}</Field.Label>
            <Input type="number" min={0} step="0.001" value={dailyLoad} onChange={(ev) => setDailyLoad(ev.target.value)} />
          </Field.Root>
          <Field.Root>
            <Field.Label>{e.tariff}</Field.Label>
            <NativeSelect.Root>
              <NativeSelect.Field value={tariffChoice} onChange={(ev) => setTariffChoice(ev.target.value)}>
                <option value="flat">{t.onboarding.onePrice}</option>
                {schemes.map((s) => (
                  <option key={s.id} value={String(s.id)} disabled={!schemeHasRates(s)}>
                    {e.official(s.title)}
                  </option>
                ))}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Field.Root>
          <Field.Root>
            <Field.Label>{e.installed}</Field.Label>
            <Input
              type="number"
              min={0}
              step="0.001"
              value={systemKWp}
              placeholder={e.installedPlaceholder}
              onChange={(ev) => setSystemKWp(ev.target.value)}
            />
            <Field.HelperText>{e.installedHelp}</Field.HelperText>
          </Field.Root>
          <Field.Root invalid={Boolean(locationProblem)}>
            <Field.Label>{e.location}</Field.Label>
            <HStack dir="ltr">
              <Input
                type="number"
                step="any"
                min={-90}
                max={90}
                aria-label={t.onboarding.latitude}
                placeholder="30.04"
                value={lat}
                onChange={(ev) => setLat(ev.target.value)}
              />
              <Input
                type="number"
                step="any"
                min={-180}
                max={180}
                aria-label={t.onboarding.longitude}
                placeholder="31.24"
                value={lng}
                onChange={(ev) => setLng(ev.target.value)}
              />
            </HStack>
            {locationProblem ? (
              <Field.ErrorText>{locationProblem}</Field.ErrorText>
            ) : (
              <Field.HelperText>{e.locationHelp}</Field.HelperText>
            )}
          </Field.Root>
          {tariffChoice === "flat" && (
            <Field.Root>
              <Field.Label>{e.pricePerKWh}</Field.Label>
              <Input type="number" min={0} step="0.0001" value={flatRate} onChange={(ev) => setFlatRate(ev.target.value)} />
            </Field.Root>
          )}
        </SimpleGrid>

        <FormAlert status="error">{updateError}</FormAlert>
        <FormAlert status="error">{remove.error ? errorMessage(remove.error, t) : undefined}</FormAlert>

        <Flex justify="space-between" gap={3} flexWrap="wrap">
          <HStack>
            <Button type="submit" colorPalette="brand" loading={update.isPending}>
              {e.save}
            </Button>
            <Button variant="ghost" onClick={onDone}>
              {t.common.cancel}
            </Button>
          </HStack>
          {confirmDelete ? (
            <HStack>
              <Text fontSize="sm">{e.confirmDelete}</Text>
              <Button
                colorPalette="red"
                loading={remove.isPending}
                onClick={() => remove.mutate(project.id, { onSuccess: () => router.replace("/dashboard") })}
              >
                {e.delete}
              </Button>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                {e.keep}
              </Button>
            </HStack>
          ) : (
            <Button variant="outline" colorPalette="red" onClick={() => setConfirmDelete(true)}>
              {e.deleteProject}
            </Button>
          )}
        </Flex>
      </Stack>
    </form>
  )
}
