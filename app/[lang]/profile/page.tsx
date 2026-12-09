"use client"

import { Link as NextLink, useRouter } from "@/i18n/navigation"
import { useI18n } from "@/i18n/I18nProvider"
import { Badge, Button, Card, DataList, Heading, HStack, Stack, Text } from "@chakra-ui/react"
import RequireAuth from "@/components/auth/RequireAuth"
import { useLogout } from "@/hooks/api/useAuth"
import type { User } from "@/network/types"

export default function ProfilePage() {
  return <RequireAuth>{(user) => <Profile user={user} />}</RequireAuth>
}

function Profile({ user }: { user: User }) {
  const logout = useLogout()
  const router = useRouter()
  const { t, f } = useI18n()
  const p = t.profile

  return (
    <Stack gap={6} maxW="2xl">
      <Heading size="2xl">{p.title}</Heading>
      <Card.Root variant="outline">
        <Card.Body>
          <DataList.Root orientation="horizontal">
            <DataList.Item>
              <DataList.ItemLabel>{t.common.name}</DataList.ItemLabel>
              <DataList.ItemValue>{user.name}</DataList.ItemValue>
            </DataList.Item>
            <DataList.Item>
              <DataList.ItemLabel>{p.email}</DataList.ItemLabel>
              <DataList.ItemValue dir="ltr">{user.email}</DataList.ItemValue>
            </DataList.Item>
            <DataList.Item>
              <DataList.ItemLabel>{p.status}</DataList.ItemLabel>
              <DataList.ItemValue>
                <Badge colorPalette={user.activated ? "green" : "orange"}>{user.activated ? p.active : p.notActivated}</Badge>
              </DataList.ItemValue>
            </DataList.Item>
            <DataList.Item>
              <DataList.ItemLabel>{p.memberSince}</DataList.ItemLabel>
              <DataList.ItemValue>{f.date(user.created_at, { day: "numeric", month: "long", year: "numeric" })}</DataList.ItemValue>
            </DataList.Item>
          </DataList.Root>
        </Card.Body>
      </Card.Root>
      <Card.Root variant="outline">
        <Card.Body gap={3}>
          <Text fontWeight="medium">{t.common.password}</Text>
          <Text fontSize="sm" color="app.muted">
            {p.passwordHelp}
          </Text>
          <HStack>
            <Button asChild variant="outline">
              <NextLink href="/forgot-password">{p.changePassword}</NextLink>
            </Button>
            <Button
              variant="ghost"
              loading={logout.isPending}
              onClick={() => logout.mutate(undefined, { onSettled: () => router.replace("/login") })}
            >
              {t.common.signOut}
            </Button>
          </HStack>
        </Card.Body>
      </Card.Root>
    </Stack>
  )
}
