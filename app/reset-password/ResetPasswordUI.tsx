"use client"

import NextLink from "next/link"
import { useSearchParams } from "next/navigation"
import { Button, Field, Link, Stack, Text } from "@chakra-ui/react"
import { type SubmitHandler, useForm } from "react-hook-form"

import AuthLayout from "../../components/auth/AuthLayout"
import FormAlert from "../../components/ui/FormAlert"
import { PasswordInput } from "../../components/ui/password-input"
import { useResetPassword } from "../../hooks/api/useAuth"
import { useYupValidationResolver } from "../../hooks/api/useYupValidation"
import { type ResetPasswordForm, resetPasswordSchema } from "../../helpers/auth/schema"
import { ApiError, errorMessage } from "../../network/responses"
import { useSession } from "../../lib/session"

export default function ResetPasswordUI() {
  const token = (useSearchParams().get("token") ?? "").trim()
  const resolver = useYupValidationResolver(resetPasswordSchema)
  const { register, handleSubmit, formState: { errors } } = useForm<ResetPasswordForm>({ resolver })
  const reset = useResetPassword()
  const clearSession = useSession((s) => s.clear)

  const onSubmit: SubmitHandler<ResetPasswordForm> = ({ password }) =>
    // The API signs out every session after a reset; drop ours too.
    reset.mutate({ token, password }, { onSuccess: () => clearSession() })

  if (!token) {
    return (
      <AuthLayout title="Link incomplete" subtitle="This page needs the link from your password reset email.">
        <Button asChild colorPalette="brand">
          <NextLink href="/forgot-password">Request a new link</NextLink>
        </Button>
      </AuthLayout>
    )
  }

  if (reset.isSuccess) {
    return (
      <AuthLayout title="Password changed" subtitle="Sign in with your new password.">
        <Button asChild colorPalette="brand" size="lg">
          <NextLink href="/login">Go to sign in</NextLink>
        </Button>
      </AuthLayout>
    )
  }

  const failure =
    reset.error instanceof ApiError && reset.error.fieldErrors.token
      ? "This reset link is invalid or has expired."
      : reset.error
        ? errorMessage(reset.error)
        : undefined

  return (
    <AuthLayout title="Choose a new password">
      <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={5}>
          <Field.Root invalid={Boolean(errors.password)}>
            <Field.Label>New password</Field.Label>
            <PasswordInput autoComplete="new-password" {...register("password")} />
            <Field.ErrorText>{errors.password?.message}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(errors.confirmPassword)}>
            <Field.Label>Confirm new password</Field.Label>
            <PasswordInput autoComplete="new-password" {...register("confirmPassword")} />
            <Field.ErrorText>{errors.confirmPassword?.message}</Field.ErrorText>
          </Field.Root>
          <FormAlert status="error">{failure}</FormAlert>
          <Button type="submit" colorPalette="brand" size="lg" loading={reset.isPending}>
            Save new password
          </Button>
        </Stack>
      </form>
      <Text textAlign="center" fontSize="sm">
        <Link asChild color="brand.700">
          <NextLink href="/forgot-password">Request a new link</NextLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
