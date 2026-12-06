"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Box,
  Button,
  Card,
  Field,
  Flex,
  Heading,
  HStack,
  Input,
  NativeSelect,
  Progress,
  SimpleGrid,
  Slider,
  Stack,
  Text,
} from "@chakra-ui/react"
import { LuHouse, LuMapPin, LuTractor } from "react-icons/lu"

import RequireAuth from "../../components/auth/RequireAuth"
import FormAlert from "../../components/ui/FormAlert"
import LoadCalculator from "../../components/ui/loadCalculator"
import { dailyKWh } from "../../components/ui/loadCalculator/appliances"
import type { SelectedLoad } from "../../components/ui/loadCalculator/types"
import { useCreateProject, useSolarEstimate, useTariffSchemes } from "../../hooks/api/useProjects"
import { errorMessage } from "../../network/responses"
import type { SiteType } from "../../network/types"
import { formatNumber } from "../../lib/solar"

const STEPS = ["Site", "Bill", "Location", "Appliances", "Review"] as const
const MAX_BILL_SLIDER = 10000

const SITES: { type: SiteType; title: string; description: string; icon: React.ReactNode }[] = [
  { type: "residential", title: "Home", description: "Villas, apartments and family homes", icon: <LuHouse size={28} /> },
  { type: "farm", title: "Farm", description: "Agriculture, livestock and desert farms", icon: <LuTractor size={28} /> },
]

export default function OnboardingPage() {
  return <RequireAuth>{() => <Onboarding />}</RequireAuth>
}

function Onboarding() {
  const router = useRouter()
  const schemes = useTariffSchemes()
  const createProject = useCreateProject()

  const [step, setStep] = useState(0)
  const [siteType, setSiteType] = useState<SiteType | null>(null)
  const [bill, setBill] = useState("")
  // "flat" or the id of a tariff scheme
  const [tariffChoice, setTariffChoice] = useState("flat")
  const [flatRate, setFlatRate] = useState("")
  const [lat, setLat] = useState("")
  const [lng, setLng] = useState("")
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<string>()
  const [loads, setLoads] = useState<SelectedLoad[]>([])
  const [title, setTitle] = useState("")

  const billNumber = Number(bill)
  const latNumber = Number(lat)
  const lngNumber = Number(lng)
  const hasLocation = lat.trim() !== "" || lng.trim() !== ""
  const selectedScheme = schemes.data?.find((s) => String(s.id) === tariffChoice)
  const currency = selectedScheme?.currency ?? "EGP"
  const daily = dailyKWh(loads)
  // Local sunshine for the appliance step's sizing; fetched once the user has
  // moved past the location step, not on every keystroke.
  const locationComplete =
    lat.trim() !== "" && lng.trim() !== "" && Math.abs(latNumber) <= 90 && Math.abs(lngNumber) <= 180
  const estimate = useSolarEstimate(
    locationComplete ? latNumber : null,
    locationComplete ? lngNumber : null,
    step > STEPS.indexOf("Location"),
  )

  // What blocks the Next button on each step, if anything.
  const stepProblem = (): string | undefined => {
    switch (STEPS[step]) {
      case "Site":
        return siteType ? undefined : "Choose the kind of site."
      case "Bill":
        if (bill.trim() === "" || !Number.isFinite(billNumber) || billNumber < 0) return "Enter your average monthly bill."
        if (tariffChoice === "flat" && !(Number(flatRate) > 0)) return "Enter the price you pay per kWh."
        return undefined
      case "Location":
        if (!hasLocation) return undefined
        if (lat.trim() === "" || lng.trim() === "") return "Enter both latitude and longitude, or leave both empty."
        if (!(latNumber >= -90 && latNumber <= 90)) return "Latitude must be between -90 and 90."
        if (!(lngNumber >= -180 && lngNumber <= 180)) return "Longitude must be between -180 and 180."
        return undefined
      case "Review":
        return title.trim() ? undefined : "Give the project a name."
      default:
        return undefined
    }
  }
  const problem = stepProblem()

  const locate = () => {
    if (!navigator.geolocation) {
      setLocationError("Your browser can't share its location. Enter the coordinates instead.")
      return
    }
    setLocating(true)
    setLocationError(undefined)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude.toFixed(5))
        setLng(position.coords.longitude.toFixed(5))
        setLocating(false)
      },
      (error) => {
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? "Location permission was denied. Enter the coordinates instead, or skip this step."
            : "Couldn't get your location. Enter the coordinates instead, or skip this step.",
        )
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 },
    )
  }

  const next = () => {
    if (problem) return
    if (STEPS[step] === "Appliances" && !title) {
      setTitle(siteType === "farm" ? "My farm" : "My home")
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  const create = () => {
    if (problem || !siteType) return
    createProject.mutate(
      {
        title: title.trim(),
        site_type: siteType,
        monthly_bill: bill.trim(),
        tariff_scheme_id: selectedScheme ? selectedScheme.id : null,
        flat_electricity_rate: selectedScheme ? null : flatRate.trim(),
        latitude: hasLocation ? latNumber : null,
        longitude: hasLocation ? lngNumber : null,
        daily_load_kwh: loads.length > 0 ? Number(daily.toFixed(3)) : null,
      },
      { onSuccess: (project) => router.push(`/projects/${project.id}`) },
    )
  }

  return (
    <Stack gap={8} maxW="4xl" mx="auto">
      <Stack gap={3}>
        <Text fontSize="sm" color="app.muted">
          Step {step + 1} of {STEPS.length} · {STEPS[step]}
        </Text>
        <Progress.Root value={((step + 1) / STEPS.length) * 100} colorPalette="brand" size="sm">
          <Progress.Track>
            <Progress.Range />
          </Progress.Track>
        </Progress.Root>
      </Stack>

      {STEPS[step] === "Site" && (
        <Stack gap={6}>
          <Heading size="2xl">What kind of site is this?</Heading>
          <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4} role="radiogroup" aria-label="Site type">
            {SITES.map((site) => {
              const active = site.type === siteType
              return (
                <Box
                  as="button"
                  key={site.type}
                  role="radio"
                  aria-checked={active}
                  onClick={() => setSiteType(site.type)}
                  textAlign="left"
                  p={6}
                  rounded="xl"
                  borderWidth="2px"
                  borderColor={active ? "brand.600" : "app.border"}
                  bg={active ? "brand.50" : "app.surface"}
                  _hover={{ borderColor: "brand.500" }}
                >
                  <Box color="brand.600">{site.icon}</Box>
                  <Text fontSize="xl" fontWeight="semibold" mt={3}>
                    {site.title}
                  </Text>
                  <Text color="app.muted" fontSize="sm">
                    {site.description}
                  </Text>
                </Box>
              )
            })}
          </SimpleGrid>
        </Stack>
      )}

      {STEPS[step] === "Bill" && (
        <Stack gap={6}>
          <Stack gap={1}>
            <Heading size="2xl">{"What's your average monthly electricity bill?"}</Heading>
            <Text color="app.muted">This helps size the right solar system for you.</Text>
          </Stack>
          <Flex align="baseline" gap={2} alignSelf="center">
            <Text fontSize="6xl" fontWeight="bold" lineHeight="1">
              {bill.trim() === "" ? "—" : formatNumber(billNumber, 2)}
            </Text>
            <Text fontSize="xl" color="app.muted">
              {currency} / month
            </Text>
          </Flex>
          <Slider.Root
            min={0}
            max={MAX_BILL_SLIDER}
            step={50}
            value={[Math.min(Number.isFinite(billNumber) ? billNumber : 0, MAX_BILL_SLIDER)]}
            onValueChange={(d) => setBill(String(d.value[0]))}
            colorPalette="brand"
            aria-label={["Monthly bill"]}
          >
            <Slider.Control>
              <Slider.Track>
                <Slider.Range />
              </Slider.Track>
              <Slider.Thumbs />
            </Slider.Control>
          </Slider.Root>
          <Field.Root>
            <Field.Label>Or type the exact amount ({currency})</Field.Label>
            <Input type="number" min={0} step="0.01" value={bill} onChange={(e) => setBill(e.target.value)} />
          </Field.Root>

          <Field.Root>
            <Field.Label>How are you charged?</Field.Label>
            <NativeSelect.Root>
              <NativeSelect.Field value={tariffChoice} onChange={(e) => setTariffChoice(e.target.value)}>
                <option value="flat">One price per kWh</option>
                {schemes.data?.map((s) => (
                  <option key={s.id} value={String(s.id)} disabled={s.tiers.length === 0}>
                    {s.title} (tiered, from {s.effective_from})
                  </option>
                ))}
              </NativeSelect.Field>
              <NativeSelect.Indicator />
            </NativeSelect.Root>
            <Field.HelperText>
              {schemes.isError
                ? "Couldn't load the tariff list; you can still enter a price per kWh."
                : "Tiered tariffs charge more per kWh as you use more each month."}
            </Field.HelperText>
          </Field.Root>
          {tariffChoice === "flat" && (
            <Field.Root>
              <Field.Label>Price per kWh ({currency})</Field.Label>
              <Input
                type="number"
                min={0}
                step="0.0001"
                value={flatRate}
                onChange={(e) => setFlatRate(e.target.value)}
                placeholder="It's printed on your bill"
              />
            </Field.Root>
          )}
        </Stack>
      )}

      {STEPS[step] === "Location" && (
        <Stack gap={6}>
          <Stack gap={1}>
            <Heading size="2xl">Where is the site?</Heading>
            <Text color="app.muted">Sunlight depends on where you are. This step is optional.</Text>
          </Stack>
          <Button alignSelf="flex-start" variant="outline" onClick={locate} loading={locating}>
            <LuMapPin /> Use my current location
          </Button>
          <FormAlert status="error">{locationError}</FormAlert>
          <HStack gap={4} align="start">
            <Field.Root>
              <Field.Label>Latitude</Field.Label>
              <Input type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)} placeholder="30.04" />
            </Field.Root>
            <Field.Root>
              <Field.Label>Longitude</Field.Label>
              <Input type="number" step="any" value={lng} onChange={(e) => setLng(e.target.value)} placeholder="31.24" />
            </Field.Root>
          </HStack>
        </Stack>
      )}

      {STEPS[step] === "Appliances" && (
        <Stack gap={6}>
          <Stack gap={1}>
            <Heading size="2xl">What do you run on electricity?</Heading>
            <Text color="app.muted">
              Add your appliances to estimate your daily use. You can skip this and add it later.
            </Text>
          </Stack>
          <LoadCalculator value={loads} onChange={setLoads} estimate={estimate.data} />
        </Stack>
      )}

      {STEPS[step] === "Review" && (
        <Stack gap={6}>
          <Heading size="2xl">Name your project</Heading>
          <Field.Root>
            <Field.Label>Project name</Field.Label>
            <Input value={title} maxLength={255} onChange={(e) => setTitle(e.target.value)} />
          </Field.Root>
          <Card.Root variant="outline">
            <Card.Body>
              <SimpleGrid columns={{ base: 1, sm: 2 }} gap={4}>
                <Summary label="Site" value={siteType === "farm" ? "Farm" : "Home"} />
                <Summary label="Monthly bill" value={`${formatNumber(billNumber, 2)} ${currency}`} />
                <Summary
                  label="Tariff"
                  value={selectedScheme ? selectedScheme.title : `${flatRate} ${currency} per kWh`}
                />
                <Summary label="Location" value={hasLocation ? `${lat}, ${lng}` : "Not given"} />
                <Summary
                  label="Daily use from appliances"
                  value={loads.length > 0 ? `${formatNumber(daily, 2)} kWh` : "Not given"}
                />
              </SimpleGrid>
            </Card.Body>
          </Card.Root>
          <FormAlert status="error">{createProject.error ? errorMessage(createProject.error) : undefined}</FormAlert>
        </Stack>
      )}

      <Stack gap={3}>
        {problem && STEPS[step] !== "Site" && (
          <Text fontSize="sm" color="fg.error">
            {problem}
          </Text>
        )}
        <Flex justify="space-between">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep((s) => Math.max(s - 1, 0))}>
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button colorPalette="brand" onClick={next} disabled={Boolean(problem)}>
              {STEPS[step] === "Appliances" && loads.length === 0 ? "Skip" : "Next"}
            </Button>
          ) : (
            <Button colorPalette="brand" onClick={create} disabled={Boolean(problem)} loading={createProject.isPending}>
              Create project
            </Button>
          )}
        </Flex>
      </Stack>
    </Stack>
  )
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <Box>
      <Text fontSize="sm" color="app.muted">
        {label}
      </Text>
      <Text fontWeight="medium">{value}</Text>
    </Box>
  )
}
