"use client"

import { useMemo } from "react"
import { Link as NextLink } from "../../../i18n/navigation"
import { useI18n } from "../../../i18n/I18nProvider"
import { Button, Field, Input, Link, Stack, Text } from "@chakra-ui/react"
import { type SubmitHandler, useForm } from "react-hook-form"

import AuthLayout from "../../auth/AuthLayout"
import FormAlert from "../../ui/FormAlert"
import { PasswordInput } from "../../ui/password-input"
import { useSignup } from "../../../hooks/api/useAuth"
import { useYupValidationResolver } from "../../../hooks/api/useYupValidation"
import { authSchemas, type SignupForm } from "../../../helpers/auth/schema"
import { ApiError, errorMessage, fieldMessage } from "../../../network/responses"

export default function SignUpUI() {
  const { t } = useI18n()
  const schema = useMemo(() => authSchemas(t.validation).signup, [t])
  const resolver = useYupValidationResolver(schema)
  const { register, handleSubmit, setError, formState: { errors } } = useForm<SignupForm>({ resolver, mode: "onTouched" })
  const signup = useSignup()

  const onSubmit: SubmitHandler<SignupForm> = (values) => {
    signup.mutate(
      { name: values.name.trim(), email: values.email.trim(), password: values.password },
      {
        onError: (error) => {
          // Show the API's field errors (e.g. "email already exists") on the fields.
          if (error instanceof ApiError) {
            for (const field of ["name", "email", "password"] as const) {
              const message = error.fieldErrors[field]
              if (message) setError(field, { message: fieldMessage(error, field, t) })
            }
          }
        },
      },
    )
  }

  if (signup.isSuccess) {
    return (
      <AuthLayout
        title={t.signup.checkEmail}
        subtitle={t.signup.sentTo(signup.data.user.email)}
      >
        <Button asChild colorPalette="brand" size="lg">
          <NextLink href="/login">{t.common.goToSignIn}</NextLink>
        </Button>
        <Text fontSize="sm" color="app.muted">
          {t.signup.noEmail}
          <Link asChild color="brand.700">
            <NextLink href="/activate">{t.signup.requestNew}</NextLink>
          </Link>
          .
        </Text>
      </AuthLayout>
    )
  }

  const fieldErrorShown = signup.error instanceof ApiError && Object.keys(signup.error.fieldErrors).length > 0

  return (
    <AuthLayout title={t.signup.title} subtitle={t.signup.subtitle}>
      <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={5}>
          <Field.Root invalid={Boolean(errors.name)}>
            <Field.Label>{t.common.name}</Field.Label>
            <Input autoComplete="name" placeholder={t.signup.namePlaceholder} {...register("name")} />
            <Field.ErrorText>{errors.name?.message}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(errors.email)}>
            <Field.Label>{t.common.emailAddress}</Field.Label>
            <Input type="email" dir="ltr" autoComplete="email" placeholder={t.common.emailPlaceholder} {...register("email")} />
            <Field.ErrorText>{errors.email?.message}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(errors.password)}>
            <Field.Label>{t.common.password}</Field.Label>
            <PasswordInput autoComplete="new-password" placeholder={t.signup.passwordPlaceholder} {...register("password")} />
            <Field.ErrorText>{errors.password?.message}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(errors.confirmPassword)}>
            <Field.Label>{t.signup.confirm}</Field.Label>
            <PasswordInput autoComplete="new-password" placeholder={t.signup.confirmPlaceholder} {...register("confirmPassword")} />
            <Field.ErrorText>{errors.confirmPassword?.message}</Field.ErrorText>
          </Field.Root>

          <FormAlert status="error">{signup.error && !fieldErrorShown ? errorMessage(signup.error, t) : undefined}</FormAlert>

          <Button type="submit" colorPalette="brand" size="lg" loading={signup.isPending}>
            {t.signup.create}
          </Button>
        </Stack>
      </form>
      <Text textAlign="center" fontSize="sm">
        {t.signup.haveAccount}
        <Link asChild color="brand.700" fontWeight="medium">
          <NextLink href="/login">{t.common.signIn}</NextLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
