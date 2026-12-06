"use client"

import { useMemo } from "react"
import { Link as NextLink } from "@/i18n/navigation"
import { useI18n } from "@/i18n/I18nProvider"
import { useSearchParams } from "next/navigation"
import { Button, Field, Link, Stack, Text } from "@chakra-ui/react"
import { type SubmitHandler, useForm } from "react-hook-form"

import AuthLayout from "@/components/auth/AuthLayout"
import FormAlert from "@/components/ui/FormAlert"
import { PasswordInput } from "@/components/ui/password-input"
import { useResetPassword } from "@/hooks/api/useAuth"
import { useYupValidationResolver } from "@/hooks/api/useYupValidation"
import { authSchemas, type ResetPasswordForm } from "@/helpers/auth/schema"
import { ApiError, errorMessage } from "@/network/responses"
import { useSession } from "@/lib/session"

export default function ResetPasswordUI() {
  const token = (useSearchParams().get("token") ?? "").trim()
  const { t } = useI18n()
  const schema = useMemo(() => authSchemas(t.validation).resetPassword, [t])
  const resolver = useYupValidationResolver(schema)
  const { register, handleSubmit, formState: { errors } } = useForm<ResetPasswordForm>({ resolver })
  const reset = useResetPassword()
  const clearSession = useSession((s) => s.clear)

  const onSubmit: SubmitHandler<ResetPasswordForm> = ({ password }) =>
    // The API signs out every session after a reset; drop ours too.
    reset.mutate({ token, password }, { onSuccess: () => clearSession() })

  if (!token) {
    return (
      <AuthLayout title={t.reset.incompleteTitle} subtitle={t.reset.incompleteSubtitle}>
        <Button asChild colorPalette="brand">
          <NextLink href="/forgot-password">{t.common.requestNewLink}</NextLink>
        </Button>
      </AuthLayout>
    )
  }

  if (reset.isSuccess) {
    return (
      <AuthLayout title={t.reset.doneTitle} subtitle={t.reset.doneSubtitle}>
        <Button asChild colorPalette="brand" size="lg">
          <NextLink href="/login">{t.common.goToSignIn}</NextLink>
        </Button>
      </AuthLayout>
    )
  }

  const failure =
    reset.error instanceof ApiError && reset.error.fieldErrors.token
      ? t.reset.invalidLink
      : reset.error
        ? errorMessage(reset.error, t)
        : undefined

  return (
    <AuthLayout title={t.reset.title}>
      <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={5}>
          <Field.Root invalid={Boolean(errors.password)}>
            <Field.Label>{t.reset.newPassword}</Field.Label>
            <PasswordInput autoComplete="new-password" {...register("password")} />
            <Field.ErrorText>{errors.password?.message}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(errors.confirmPassword)}>
            <Field.Label>{t.reset.confirmNew}</Field.Label>
            <PasswordInput autoComplete="new-password" {...register("confirmPassword")} />
            <Field.ErrorText>{errors.confirmPassword?.message}</Field.ErrorText>
          </Field.Root>
          <FormAlert status="error">{failure}</FormAlert>
          <Button type="submit" colorPalette="brand" size="lg" loading={reset.isPending}>
            {t.reset.save}
          </Button>
        </Stack>
      </form>
      <Text textAlign="center" fontSize="sm">
        <Link asChild color="brand.700">
          <NextLink href="/forgot-password">{t.common.requestNewLink}</NextLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
