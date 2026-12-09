"use client"

import { useState, type FormEvent } from "react"
import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Clipboard,
  Code,
  Field,
  Heading,
  HStack,
  IconButton,
  Input,
  Link,
  Stack,
  Table,
  Text,
} from "@chakra-ui/react"
import { LuCopy, LuCheck } from "react-icons/lu"

import FormAlert from "@/components/ui/FormAlert"
import {
  useCreateDevice,
  useDeleteDevice,
  useDevices,
  useRotateDeviceKey,
  useUpdateDevice,
} from "@/hooks/api/useProjects"
import { errorMessage } from "@/network/responses"
import { BASE_URL } from "@/network/client"
import type { Device } from "@/network/types"
import { useI18n } from "@/i18n/I18nProvider"
import { Link as NextLink } from "@/i18n/navigation"

const API_URL = BASE_URL

/** Shows a freshly issued device key; it can't be retrieved again later. */
function NewKey({ device, apiKey, onClose }: { device: Device; apiKey: string; onClose: () => void }) {
  // The timestamp is taken once, when the key is shown.
  const [example] = useState(
    () => `curl -X POST ${API_URL}/telemetry \\
  -H "X-Device-Key: ${apiKey}" -H "Content-Type: application/json" \\
  -d '{"readings":[{"recorded_at":"${new Date().toISOString().slice(0, 19)}Z","pv_power_watts":1500,"load_power_watts":900,"grid_power_watts":-600,"battery_soc_pct":80,"battery_capacity_kwh":10}]}'`,
  )
  const { t } = useI18n()
  const dv = t.devices
  return (
    <Alert.Root status="success" alignItems="start">
      <Alert.Indicator />
      <Alert.Content gap={3} minW={0}>
        <Alert.Title>{dv.keyFor(device.name ?? device.device_uid)}</Alert.Title>
        <Alert.Description>{dv.keyOnce}</Alert.Description>
        <Clipboard.Root value={apiKey}>
          <HStack dir="ltr">
            <Code fontSize="sm" px={2} py={1} wordBreak="break-all">
              {apiKey}
            </Code>
            <Clipboard.Trigger asChild>
              <IconButton size="xs" variant="outline" aria-label={dv.copyKey}>
                <Clipboard.Indicator copied={<LuCheck />}>
                  <LuCopy />
                </Clipboard.Indicator>
              </IconButton>
            </Clipboard.Trigger>
          </HStack>
        </Clipboard.Root>
        <Text fontSize="sm">{dv.example}</Text>
        <Box as="pre" dir="ltr" fontSize="xs" p={3} bg="app.background" rounded="md" overflowX="auto" whiteSpace="pre">
          {example}
        </Box>
        <HStack gap={3} flexWrap="wrap">
          <Button size="sm" variant="outline" onClick={onClose}>
            {dv.saved}
          </Button>
          <Link asChild fontSize="sm" color="brand.700" fontWeight="medium">
            <NextLink href="/guide">{dv.guideLink}</NextLink>
          </Link>
        </HStack>
      </Alert.Content>
    </Alert.Root>
  )
}

export default function DevicesSection({ projectId }: { projectId: number }) {
  const devices = useDevices(projectId)
  const create = useCreateDevice(projectId)
  const update = useUpdateDevice(projectId)
  const rotate = useRotateDeviceKey(projectId)
  const remove = useDeleteDevice(projectId)

  const [uid, setUid] = useState("")
  const [name, setName] = useState("")
  const [issued, setIssued] = useState<{ device: Device; apiKey: string } | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)
  const { t, f } = useI18n()
  const dv = t.devices

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!uid.trim()) return
    create.mutate(
      { device_uid: uid.trim(), ...(name.trim() ? { name: name.trim() } : {}) },
      {
        onSuccess: (res) => {
          setIssued({ device: res.data, apiKey: res.api_key })
          setUid("")
          setName("")
        },
      },
    )
  }

  const actionError = update.error ?? rotate.error ?? remove.error

  return (
    <Card.Root variant="outline">
      <Card.Header>
        <Heading size="md">{dv.title}</Heading>
        <Text fontSize="sm" color="app.muted">
          {dv.subtitle}{" "}
          <Link asChild color="brand.700" fontWeight="medium">
            <NextLink href="/guide">{dv.guideLink}</NextLink>
          </Link>
        </Text>
      </Card.Header>
      <Card.Body gap={6}>
        {issued && <NewKey device={issued.device} apiKey={issued.apiKey} onClose={() => setIssued(null)} />}
        <FormAlert status="error">
          {devices.error ? errorMessage(devices.error, t) : actionError ? errorMessage(actionError, t) : undefined}
        </FormAlert>

        {devices.data && devices.data.length > 0 && (
          <Table.ScrollArea borderWidth="1px" rounded="md">
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>{dv.colName}</Table.ColumnHeader>
                  <Table.ColumnHeader>{dv.colId}</Table.ColumnHeader>
                  <Table.ColumnHeader>{dv.colStatus}</Table.ColumnHeader>
                  <Table.ColumnHeader>{dv.colLast}</Table.ColumnHeader>
                  <Table.ColumnHeader title={dv.batteryHelp}>{dv.colBattery}</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">{dv.colActions}</Table.ColumnHeader>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {devices.data.map((d) => (
                  <Table.Row key={d.id}>
                    <Table.Cell>{d.name ?? "—"}</Table.Cell>
                    <Table.Cell fontFamily="mono" fontSize="xs">
                      {d.device_uid}
                    </Table.Cell>
                    <Table.Cell>
                      <Badge colorPalette={d.is_active ? "green" : "gray"}>{d.is_active ? dv.active : dv.disabled}</Badge>
                    </Table.Cell>
                    <Table.Cell>{d.last_seen_at ? f.dateTime(d.last_seen_at) : dv.never}</Table.Cell>
                    <Table.Cell title={dv.batteryHelp}>
                      {d.battery_capacity_kwh === null ? "—" : dv.batteryCapacity(f.number(d.battery_capacity_kwh, 1))}
                    </Table.Cell>
                    <Table.Cell>
                      <HStack justify="end" gap={1}>
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => update.mutate({ id: d.id, is_active: !d.is_active })}
                        >
                          {d.is_active ? dv.disable : dv.enable}
                        </Button>
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() =>
                            rotate.mutate(d.id, { onSuccess: (res) => setIssued({ device: res.data, apiKey: res.api_key }) })
                          }
                        >
                          {dv.newKey}
                        </Button>
                        {confirmDelete === d.id ? (
                          <Button
                            size="xs"
                            colorPalette="red"
                            loading={remove.isPending}
                            onClick={() => remove.mutate(d.id, { onSettled: () => setConfirmDelete(null) })}
                          >
                            {dv.deleteWithData}
                          </Button>
                        ) : (
                          <Button size="xs" variant="ghost" colorPalette="red" onClick={() => setConfirmDelete(d.id)}>
                            {dv.remove}
                          </Button>
                        )}
                      </HStack>
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table.Body>
            </Table.Root>
          </Table.ScrollArea>
        )}

        <form method="post" onSubmit={submit}>
          <Stack gap={3}>
            <Text fontWeight="medium">{dv.add}</Text>
            <HStack gap={3} align="end" flexWrap="wrap">
              <Field.Root flex="1" minW="48" invalid={Boolean(create.error)}>
                <Field.Label>{dv.colId}</Field.Label>
                <Input dir="ltr" value={uid} maxLength={100} onChange={(e) => setUid(e.target.value)} placeholder={dv.idPlaceholder} />
              </Field.Root>
              <Field.Root flex="1" minW="48">
                <Field.Label>{dv.nameOptional}</Field.Label>
                <Input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder={dv.namePlaceholder} />
              </Field.Root>
              <Button type="submit" colorPalette="brand" loading={create.isPending} disabled={!uid.trim()}>
                {dv.addButton}
              </Button>
            </HStack>
            <FormAlert status="error">{create.error ? errorMessage(create.error, t) : undefined}</FormAlert>
          </Stack>
        </form>
      </Card.Body>
    </Card.Root>
  )
}
