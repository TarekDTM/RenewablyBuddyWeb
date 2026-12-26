"use client"

import { useMemo } from "react"
import { useSearchParams } from "next/navigation"
import { Link as NextLink, useRouter } from "../../../i18n/navigation"
import { useI18n } from "../../../i18n/I18nProvider"
import { Box, Button, Code, Field, Input, Link, Stack, Text } from "@chakra-ui/react"
import { type SubmitHandler, useForm } from "react-hook-form"

import AuthLayout from "../../auth/AuthLayout"
import FormAlert from "../../ui/FormAlert"
import { PasswordInput } from "../../ui/password-input"
import { useLogin } from "../../../hooks/api/useAuth"
import { useYupValidationResolver } from "../../../hooks/api/useYupValidation"
import { authSchemas, type LoginForm } from "../../../helpers/auth/schema"
import { ApiError, errorMessage } from "../../../network/responses"
import { safeRedirect } from "../../../lib/safeRedirect"
import { DEMO_ACCOUNT } from "../../../lib/demo"

export default function LoginUI() {
  const router = useRouter()
  const searchParams = useSearchParams()
  // `next` may already carry a language (/ar/projects/3); the router adds one if not.
  const next = safeRedirect(searchParams.get("next"))
  const { t } = useI18n()

  const schema = useMemo(() => authSchemas(t.validation).login, [t])
  const resolver = useYupValidationResolver(schema)
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({ resolver })
  const login = useLogin()

  const openDemo = () => {
    if (DEMO_ACCOUNT) login.mutate(DEMO_ACCOUNT, { onSuccess: () => router.replace(next) })
  }

  const onSubmit: SubmitHandler<LoginForm> = (values) => {
    login.mutate(
      { email: values.email.trim(), password: values.password },
      { onSuccess: () => router.replace(next) },
    )
  }

  const failure =
    login.error instanceof ApiError && login.error.status === 401
      ? t.login.wrongCredentials
      : login.error
        ? errorMessage(login.error, t)
        : undefined

  return (
    <AuthLayout title={t.login.title} subtitle={t.login.subtitle}>
      {DEMO_ACCOUNT && (
        <Box borderWidth="1px" borderColor="brand.emphasized" bg="brand.subtle" rounded="lg" p={4}>
          <Stack gap={3}>
            <Stack gap={1}>
              <Text fontWeight="semibold" color="brand.fg">
                {t.demo.title}
              </Text>
              <Text fontSize="sm" color="app.muted">
                {t.demo.body}
              </Text>
            </Stack>
            <Button colorPalette="brand" loading={login.isPending} onClick={openDemo}>
              {t.demo.button}
            </Button>
            <Text fontSize="xs" color="app.muted">
              {t.demo.account}:{" "}
              <Code fontSize="xs" dir="ltr">
                {DEMO_ACCOUNT.email}
              </Code>{" "}
              /{" "}
              <Code fontSize="xs" dir="ltr">
                {DEMO_ACCOUNT.password}
              </Code>
            </Text>
          </Stack>
        </Box>
      )}
      <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={5}>
          <Field.Root invalid={Boolean(errors.email)}>
            <Field.Label>{t.common.emailAddress}</Field.Label>
            <Input type="email" dir="ltr" autoComplete="email" placeholder={t.common.emailPlaceholder} {...register("email")} />
            <Field.ErrorText>{errors.email?.message}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(errors.password)}>
            <Field.Label>{t.common.password}</Field.Label>
            <PasswordInput autoComplete="current-password" placeholder={t.common.password} {...register("password")} />
            <Field.ErrorText>{errors.password?.message}</Field.ErrorText>
          </Field.Root>
          <Link asChild alignSelf="flex-end" fontSize="sm" color="brand.700">
            <NextLink href="/forgot-password">{t.login.forgot}</NextLink>
          </Link>

          <FormAlert status="error">{failure}</FormAlert>

          <Button type="submit" colorPalette="brand" size="lg" loading={login.isPending}>
            {t.common.signIn}
          </Button>
        </Stack>
      </form>
      <Text textAlign="center" fontSize="sm">
        {t.login.noAccount}
        <Link asChild color="brand.700" fontWeight="medium">
          <NextLink href="/signup">{t.login.createOne}</NextLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
