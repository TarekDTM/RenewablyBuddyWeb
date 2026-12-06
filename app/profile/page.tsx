"use client"

import NextLink from "next/link"
import { useRouter } from "next/navigation"
import { Badge, Button, Card, DataList, Heading, HStack, Stack, Text } from "@chakra-ui/react"
import RequireAuth from "../../components/auth/RequireAuth"
import { useLogout } from "../../hooks/api/useAuth"
import type { User } from "../../network/types"

export default function ProfilePage() {
  return <RequireAuth>{(user) => <Profile user={user} />}</RequireAuth>
}

function Profile({ user }: { user: User }) {
  const logout = useLogout()
  const router = useRouter()

  return (
    <Stack gap={6} maxW="2xl">
      <Heading size="2xl">Account</Heading>
      <Card.Root variant="outline">
        <Card.Body>
          <DataList.Root orientation="horizontal">
            <DataList.Item>
              <DataList.ItemLabel>Name</DataList.ItemLabel>
              <DataList.ItemValue>{user.name}</DataList.ItemValue>
            </DataList.Item>
            <DataList.Item>
              <DataList.ItemLabel>Email</DataList.ItemLabel>
              <DataList.ItemValue>{user.email}</DataList.ItemValue>
            </DataList.Item>
            <DataList.Item>
              <DataList.ItemLabel>Status</DataList.ItemLabel>
              <DataList.ItemValue>
                <Badge colorPalette={user.activated ? "green" : "orange"}>{user.activated ? "Active" : "Not activated"}</Badge>
              </DataList.ItemValue>
            </DataList.Item>
            <DataList.Item>
              <DataList.ItemLabel>Member since</DataList.ItemLabel>
              <DataList.ItemValue>{new Date(user.created_at).toLocaleDateString()}</DataList.ItemValue>
            </DataList.Item>
          </DataList.Root>
        </Card.Body>
      </Card.Root>
      <Card.Root variant="outline">
        <Card.Body gap={3}>
          <Text fontWeight="medium">Password</Text>
          <Text fontSize="sm" color="app.muted">
            {"We'll email you a link to choose a new one. Changing it signs you out on every device."}
          </Text>
          <HStack>
            <Button asChild variant="outline">
              <NextLink href="/forgot-password">Change password</NextLink>
            </Button>
            <Button
              variant="ghost"
              loading={logout.isPending}
              onClick={() => logout.mutate(undefined, { onSettled: () => router.replace("/login") })}
            >
              Sign out
            </Button>
          </HStack>
        </Card.Body>
      </Card.Root>
    </Stack>
  )
}
