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
  Stack,
  Table,
  Text,
} from "@chakra-ui/react"
import { LuCopy, LuCheck } from "react-icons/lu"

import FormAlert from "../../../components/ui/FormAlert"
import {
  useCreateDevice,
  useDeleteDevice,
  useDevices,
  useRotateDeviceKey,
  useUpdateDevice,
} from "../../../hooks/api/useProjects"
import { errorMessage } from "../../../network/responses"
import type { Device } from "../../../network/types"

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/v1").trim().replace(/\/+$/, "")

/** Shows a freshly issued device key; it can't be retrieved again later. */
function NewKey({ device, apiKey, onClose }: { device: Device; apiKey: string; onClose: () => void }) {
  const example = `curl -X POST ${API_URL}/telemetry \\
  -H "X-Device-Key: ${apiKey}" -H "Content-Type: application/json" \\
  -d '{"readings":[{"recorded_at":"${new Date().toISOString().slice(0, 19)}Z","pv_power_watts":1500,"load_power_watts":900,"grid_power_watts":-600,"battery_soc_pct":80}]}'`
  return (
    <Alert.Root status="success" alignItems="start">
      <Alert.Indicator />
      <Alert.Content gap={3} minW={0}>
        <Alert.Title>Key for {device.name ?? device.device_uid}</Alert.Title>
        <Alert.Description>
          Copy it into the device now. For security it is not stored and won&apos;t be shown again.
        </Alert.Description>
        <Clipboard.Root value={apiKey}>
          <HStack>
            <Code fontSize="sm" px={2} py={1} wordBreak="break-all">
              {apiKey}
            </Code>
            <Clipboard.Trigger asChild>
              <IconButton size="xs" variant="outline" aria-label="Copy key">
                <Clipboard.Indicator copied={<LuCheck />}>
                  <LuCopy />
                </Clipboard.Indicator>
              </IconButton>
            </Clipboard.Trigger>
          </HStack>
        </Clipboard.Root>
        <Text fontSize="sm">The device sends readings like this (up to 500 at a time):</Text>
        <Box as="pre" fontSize="xs" p={3} bg="app.background" rounded="md" overflowX="auto" whiteSpace="pre">
          {example}
        </Box>
        <Button size="sm" variant="outline" alignSelf="flex-start" onClick={onClose}>
          I&apos;ve saved the key
        </Button>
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
        <Heading size="md">Devices</Heading>
        <Text fontSize="sm" color="app.muted">
          Inverters or meters on site that send readings to Renewable Buddy.
        </Text>
      </Card.Header>
      <Card.Body gap={6}>
        {issued && <NewKey device={issued.device} apiKey={issued.apiKey} onClose={() => setIssued(null)} />}
        <FormAlert status="error">
          {devices.error ? errorMessage(devices.error) : actionError ? errorMessage(actionError) : undefined}
        </FormAlert>

        {devices.data && devices.data.length > 0 && (
          <Table.ScrollArea borderWidth="1px" rounded="md">
            <Table.Root size="sm">
              <Table.Header>
                <Table.Row>
                  <Table.ColumnHeader>Name</Table.ColumnHeader>
                  <Table.ColumnHeader>Device ID</Table.ColumnHeader>
                  <Table.ColumnHeader>Status</Table.ColumnHeader>
                  <Table.ColumnHeader>Last reading</Table.ColumnHeader>
                  <Table.ColumnHeader textAlign="end">Actions</Table.ColumnHeader>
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
                      <Badge colorPalette={d.is_active ? "green" : "gray"}>{d.is_active ? "Active" : "Disabled"}</Badge>
                    </Table.Cell>
                    <Table.Cell>{d.last_seen_at ? new Date(d.last_seen_at).toLocaleString() : "Never"}</Table.Cell>
                    <Table.Cell>
                      <HStack justify="end" gap={1}>
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => update.mutate({ id: d.id, is_active: !d.is_active })}
                        >
                          {d.is_active ? "Disable" : "Enable"}
                        </Button>
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() =>
                            rotate.mutate(d.id, { onSuccess: (res) => setIssued({ device: res.data, apiKey: res.api_key }) })
                          }
                        >
                          New key
                        </Button>
                        {confirmDelete === d.id ? (
                          <Button
                            size="xs"
                            colorPalette="red"
                            loading={remove.isPending}
                            onClick={() => remove.mutate(d.id, { onSettled: () => setConfirmDelete(null) })}
                          >
                            Delete with its data
                          </Button>
                        ) : (
                          <Button size="xs" variant="ghost" colorPalette="red" onClick={() => setConfirmDelete(d.id)}>
                            Remove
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
            <Text fontWeight="medium">Add a device</Text>
            <HStack gap={3} align="end" flexWrap="wrap">
              <Field.Root flex="1" minW="48" invalid={Boolean(create.error)}>
                <Field.Label>Device ID</Field.Label>
                <Input value={uid} maxLength={100} onChange={(e) => setUid(e.target.value)} placeholder="MAC address or serial number" />
              </Field.Root>
              <Field.Root flex="1" minW="48">
                <Field.Label>Name (optional)</Field.Label>
                <Input value={name} maxLength={100} onChange={(e) => setName(e.target.value)} placeholder="Roof inverter" />
              </Field.Root>
              <Button type="submit" colorPalette="brand" loading={create.isPending} disabled={!uid.trim()}>
                Add device
              </Button>
            </HStack>
            <FormAlert status="error">{create.error ? errorMessage(create.error) : undefined}</FormAlert>
          </Stack>
        </form>
      </Card.Body>
    </Card.Root>
  )
}
