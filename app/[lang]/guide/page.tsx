"use client"

import type { ReactNode } from "react"
import {
  Badge,
  Box,
  Button,
  Card,
  Clipboard,
  Code,
  DataList,
  Flex,
  Heading,
  HStack,
  IconButton,
  List,
  Stack,
  Table,
  Tabs,
  Text,
} from "@chakra-ui/react"
import { LuCheck, LuCopy } from "react-icons/lu"

import RequireAuth from "@/components/auth/RequireAuth"
import { Link as NextLink } from "@/i18n/navigation"
import { useI18n } from "@/i18n/I18nProvider"
import { publicApiUrl } from "@/network/client"

// The examples are code, so they stay in English in both languages.
const examples = (TELEMETRY_URL: string) => ({
  curl: `curl -X POST ${TELEMETRY_URL} \\
  -H "X-Device-Key: rbd_YOUR_DEVICE_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"readings":[{"recorded_at":"2026-12-05T10:41:00Z","pv_power_watts":1500,"load_power_watts":900,"grid_power_watts":-600,"battery_soc_pct":80}]}'`,

  python: `import datetime, time
import requests

API_URL = "${TELEMETRY_URL}"
DEVICE_KEY = "rbd_YOUR_DEVICE_KEY"  # shown once when you added the device


def minute_start():
    now = datetime.datetime.now(datetime.timezone.utc)
    return now.replace(second=0, microsecond=0).strftime("%Y-%m-%dT%H:%M:%SZ")


def send(readings):
    """True when stored; False to try again later."""
    r = requests.post(API_URL, json={"readings": readings},
                      headers={"X-Device-Key": DEVICE_KEY}, timeout=10)
    if r.status_code == 200:
        return True                       # {"stored": n, "skipped": m}
    if r.status_code in (401, 422):       # wrong key or invalid data: fix it first
        raise SystemExit(f"{r.status_code}: {r.text}")
    return False                          # 429 or 5xx: wait and resend


pending = []
while True:
    # Replace these numbers with your inverter's readings for this minute.
    pending.append({
        "recorded_at": minute_start(),
        "pv_power_watts": 1500,
        "load_power_watts": 900,
        "grid_power_watts": -600,
        "battery_soc_pct": 80,
    })
    try:
        if send(pending[:500]):
            pending = pending[500:]
    except requests.RequestException:
        pass                              # offline: keep them for the next try
    time.sleep(60)`,

  esp32: `#include <WiFi.h>
#include <HTTPClient.h>
#include <time.h>

const char* WIFI_SSID  = "your-wifi";
const char* WIFI_PASS  = "your-wifi-password";
const char* API_URL    = "${TELEMETRY_URL}";
const char* DEVICE_KEY = "rbd_YOUR_DEVICE_KEY";

void setup() {
  WiFi.begin(WIFI_SSID, WIFI_PASS);
  while (WiFi.status() != WL_CONNECTED) delay(500);
  configTime(0, 0, "pool.ntp.org");           // readings are stamped in UTC
  while (time(nullptr) < 1700000000) delay(500);
}

void loop() {
  time_t now = time(nullptr);
  now -= now % 60;                             // the start of this minute
  char stamp[21];
  strftime(stamp, sizeof stamp, "%Y-%m-%dT%H:%M:%SZ", gmtime(&now));

  float pv = 1500, load = 900, grid = -600;    // read these from your inverter
  char body[256];
  snprintf(body, sizeof body,
    "{\\"readings\\":[{\\"recorded_at\\":\\"%s\\",\\"pv_power_watts\\":%.0f,"
    "\\"load_power_watts\\":%.0f,\\"grid_power_watts\\":%.0f}]}",
    stamp, pv, load, grid);

  HTTPClient http;
  http.begin(API_URL);   // for an https address, pass a WiFiClientSecure with the server's CA
  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_KEY);
  int status = http.POST(body);
  http.end();
  // 200: stored. 401: wrong or disabled key. 422: invalid data.
  // 429, 5xx or no connection: keep the reading and send it again later.

  delay(60000);
}`,
})

type ExampleKey = keyof ReturnType<typeof examples>

const FIELDS = [
  { name: "recorded_at", unit: null },
  { name: "pv_power_watts", unit: "W" },
  { name: "load_power_watts", unit: "W" },
  { name: "grid_power_watts", unit: "W" },
  { name: "battery_soc_pct", unit: "%" },
  { name: "battery_voltage_v", unit: "V" },
  { name: "battery_capacity_kwh", unit: "kWh" },
  { name: "irradiance_wm2", unit: "W/m²" },
  { name: "panel_temp_c", unit: "°C" },
  { name: "strings", unit: "V, A" },
] as const

const ANSWERS = [
  { code: "200", palette: "green", key: "ok" },
  { code: "401", palette: "orange", key: "unauthorized" },
  { code: "422", palette: "orange", key: "invalid" },
  { code: "429 / 5xx", palette: "gray", key: "retry" },
] as const

export default function DeviceGuidePage() {
  return <RequireAuth>{() => <DeviceGuide />}</RequireAuth>
}

/** A block of code, always left to right, with a copy button. */
function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <Box position="relative" dir="ltr">
      <Box
        as="pre"
        fontSize="xs"
        p={4}
        pe={12}
        bg="app.background"
        borderWidth="1px"
        borderColor="app.border"
        rounded="md"
        overflowX="auto"
        whiteSpace="pre"
      >
        {code}
      </Box>
      <Clipboard.Root value={code} position="absolute" top={2} insetEnd={2}>
        <Clipboard.Trigger asChild>
          <IconButton size="xs" variant="outline" bg="app.surface" aria-label={label}>
            <Clipboard.Indicator copied={<LuCheck />}>
              <LuCopy />
            </Clipboard.Indicator>
          </IconButton>
        </Clipboard.Trigger>
      </Clipboard.Root>
    </Box>
  )
}

function Step({ n, title, children }: { n?: number; title: string; children: ReactNode }) {
  return (
    <Card.Root variant="outline">
      <Card.Header>
        <HStack gap={3}>
          {n !== undefined && (
            <Flex
              align="center"
              justify="center"
              boxSize={8}
              flexShrink={0}
              rounded="full"
              bg="brand.50"
              color="brand.700"
              fontWeight="semibold"
            >
              {n}
            </Flex>
          )}
          <Heading size="md">{title}</Heading>
        </HStack>
      </Card.Header>
      <Card.Body gap={4}>{children}</Card.Body>
    </Card.Root>
  )
}

function DeviceGuide() {
  const { t } = useI18n()
  const g = t.guide
  // RequireAuth renders this in the browser only, so window is there.
  const TELEMETRY_URL = `${publicApiUrl()}/telemetry`
  const EXAMPLES = examples(TELEMETRY_URL)

  return (
    <Stack gap={6} maxW="4xl">
      <Stack gap={1}>
        <Heading size="2xl">{g.title}</Heading>
        <Text color="app.muted">{g.intro}</Text>
      </Stack>

      <Step n={1} title={g.add.title}>
        <Text>{g.add.body}</Text>
        <Button asChild size="sm" variant="outline" alignSelf="flex-start">
          <NextLink href="/dashboard">{g.add.link}</NextLink>
        </Button>
      </Step>

      <Step n={2} title={g.key.title}>
        <Text>{g.key.body}</Text>
        <Text color="app.muted" fontSize="sm">
          {g.key.tip}
        </Text>
      </Step>

      <Step n={3} title={g.send.title}>
        <Text>{g.send.body}</Text>
        <DataList.Root orientation="horizontal">
          <DataList.Item>
            <DataList.ItemLabel>{g.send.address}</DataList.ItemLabel>
            <DataList.ItemValue dir="ltr">
              <Code wordBreak="break-all">POST {TELEMETRY_URL}</Code>
            </DataList.ItemValue>
          </DataList.Item>
          <DataList.Item>
            <DataList.ItemLabel>{g.send.headers}</DataList.ItemLabel>
            <DataList.ItemValue dir="ltr">
              <Stack gap={1} align="start">
                <Code>X-Device-Key: rbd_…</Code>
                <Code>Content-Type: application/json</Code>
              </Stack>
            </DataList.ItemValue>
          </DataList.Item>
        </DataList.Root>
        <Text>{g.send.examples}</Text>
        <Tabs.Root defaultValue="curl" variant="enclosed" size="sm">
          <Tabs.List dir="ltr">
            <Tabs.Trigger value="curl">curl</Tabs.Trigger>
            <Tabs.Trigger value="python">Python</Tabs.Trigger>
            <Tabs.Trigger value="esp32">ESP32 (Arduino)</Tabs.Trigger>
          </Tabs.List>
          {(Object.keys(EXAMPLES) as ExampleKey[]).map((k) => (
            <Tabs.Content key={k} value={k}>
              <CodeBlock code={EXAMPLES[k]} label={g.copy} />
            </Tabs.Content>
          ))}
        </Tabs.Root>
      </Step>

      <Step n={4} title={g.check.title}>
        <Text>{g.check.body}</Text>
        <Text color="app.muted" fontSize="sm">
          {g.check.none}
        </Text>
      </Step>

      <Step title={g.fields.title}>
        <Text>{g.fields.intro}</Text>
        <Table.ScrollArea borderWidth="1px" rounded="md">
          <Table.Root size="sm">
            <Table.Header>
              <Table.Row>
                <Table.ColumnHeader>{g.fields.colField}</Table.ColumnHeader>
                <Table.ColumnHeader>{g.fields.colUnit}</Table.ColumnHeader>
                <Table.ColumnHeader>{g.fields.colMeaning}</Table.ColumnHeader>
              </Table.Row>
            </Table.Header>
            <Table.Body>
              {FIELDS.map((field) => (
                <Table.Row key={field.name}>
                  <Table.Cell dir="ltr" textAlign="start">
                    <Code fontSize="xs">{field.name}</Code>
                    {field.name === "recorded_at" && (
                      <Badge ms={2} size="sm" colorPalette="brand">
                        {g.fields.required}
                      </Badge>
                    )}
                  </Table.Cell>
                  <Table.Cell whiteSpace="nowrap">{field.unit ?? g.fields.utcTime}</Table.Cell>
                  <Table.Cell>{g.fields.meaning[field.name]}</Table.Cell>
                </Table.Row>
              ))}
            </Table.Body>
          </Table.Root>
        </Table.ScrollArea>
        <Text color="app.muted" fontSize="sm">
          {g.fields.health}
        </Text>
      </Step>

      <Step title={g.rules.title}>
        <List.Root gap={2} ps={5}>
          {g.rules.items.map((rule) => (
            <List.Item key={rule}>{rule}</List.Item>
          ))}
        </List.Root>
      </Step>

      <Step title={g.answers.title}>
        <Stack gap={3}>
          {ANSWERS.map((a) => (
            <HStack key={a.code} align="start" gap={3}>
              <Badge colorPalette={a.palette} minW={20} justifyContent="center" dir="ltr" flexShrink={0}>
                {a.code}
              </Badge>
              <Text>{g.answers[a.key]}</Text>
            </HStack>
          ))}
        </Stack>
      </Step>
    </Stack>
  )
}
