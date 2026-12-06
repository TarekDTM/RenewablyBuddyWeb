"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Button, Field, Flex, HStack, Input, NativeSelect, SimpleGrid, Stack, Text } from "@chakra-ui/react"

import FormAlert from "../../../components/ui/FormAlert"
import { useDeleteProject, useUpdateProject } from "../../../hooks/api/useProjects"
import { ApiError, errorMessage } from "../../../network/responses"
import type { Project, SiteType, TariffScheme } from "../../../network/types"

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
    (lat.trim() === "") !== (lng.trim() === "") ? "Enter both latitude and longitude, or leave both empty." : undefined

  const submit = (e: FormEvent) => {
    e.preventDefault()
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
      ? "This project was changed somewhere else. Reload the page and try again."
      : update.error
        ? errorMessage(update.error)
        : undefined

  return (
    <form method="post" onSubmit={submit}>
      <Stack gap={5}>
        <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
          <Field.Root>
            <Field.Label>Name</Field.Label>
            <Input value={title} maxLength={255} onChange={(e) => setTitle(e.target.value)} />
          </Field.Root>
          <Field.Root>
            <Field.Label>Site</Field.Label>
            <NativeSelect.Root>
              <NativeSelect.Field value={siteType} onChange={(e) => setSiteType(e.target.value as SiteType)}>
                <option value="residential">Home</option>
                <option value="farm">Farm</option>
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Field.Root>
          <Field.Root>
            <Field.Label>Monthly bill</Field.Label>
            <Input type="number" min={0} step="0.01" value={bill} onChange={(e) => setBill(e.target.value)} />
          </Field.Root>
          <Field.Root>
            <Field.Label>Daily use (kWh, optional)</Field.Label>
            <Input type="number" min={0} step="0.001" value={dailyLoad} onChange={(e) => setDailyLoad(e.target.value)} />
          </Field.Root>
          <Field.Root>
            <Field.Label>Tariff</Field.Label>
            <NativeSelect.Root>
              <NativeSelect.Field value={tariffChoice} onChange={(e) => setTariffChoice(e.target.value)}>
                <option value="flat">One price per kWh</option>
                {schemes.map((s) => (
                  <option key={s.id} value={String(s.id)} disabled={s.tiers.length === 0}>
                    {s.title} (tiered)
                  </option>
                ))}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
          </Field.Root>
          <Field.Root>
            <Field.Label>Installed solar (kWp)</Field.Label>
            <Input
              type="number"
              min={0}
              step="0.001"
              value={systemKWp}
              placeholder="Leave empty if not installed yet"
              onChange={(e) => setSystemKWp(e.target.value)}
            />
            <Field.HelperText>Used to compare your panels&apos; output with what they should produce.</Field.HelperText>
          </Field.Root>
          <Field.Root invalid={Boolean(locationProblem)}>
            <Field.Label>Location (latitude, longitude)</Field.Label>
            <HStack>
              <Input
                type="number"
                step="any"
                min={-90}
                max={90}
                aria-label="Latitude"
                placeholder="30.04"
                value={lat}
                onChange={(e) => setLat(e.target.value)}
              />
              <Input
                type="number"
                step="any"
                min={-180}
                max={180}
                aria-label="Longitude"
                placeholder="31.24"
                value={lng}
                onChange={(e) => setLng(e.target.value)}
              />
            </HStack>
            {locationProblem ? (
              <Field.ErrorText>{locationProblem}</Field.ErrorText>
            ) : (
              <Field.HelperText>Gives a sizing estimate based on local sunshine.</Field.HelperText>
            )}
          </Field.Root>
          {tariffChoice === "flat" && (
            <Field.Root>
              <Field.Label>Price per kWh</Field.Label>
              <Input type="number" min={0} step="0.0001" value={flatRate} onChange={(e) => setFlatRate(e.target.value)} />
            </Field.Root>
          )}
        </SimpleGrid>

        <FormAlert status="error">{updateError}</FormAlert>
        <FormAlert status="error">{remove.error ? errorMessage(remove.error) : undefined}</FormAlert>

        <Flex justify="space-between" gap={3} flexWrap="wrap">
          <HStack>
            <Button type="submit" colorPalette="brand" loading={update.isPending}>
              Save changes
            </Button>
            <Button variant="ghost" onClick={onDone}>
              Cancel
            </Button>
          </HStack>
          {confirmDelete ? (
            <HStack>
              <Text fontSize="sm">Delete the project, its devices and all readings?</Text>
              <Button
                colorPalette="red"
                loading={remove.isPending}
                onClick={() => remove.mutate(project.id, { onSuccess: () => router.replace("/dashboard") })}
              >
                Delete
              </Button>
              <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
                Keep
              </Button>
            </HStack>
          ) : (
            <Button variant="outline" colorPalette="red" onClick={() => setConfirmDelete(true)}>
              Delete project
            </Button>
          )}
        </Flex>
      </Stack>
    </form>
  )
}
