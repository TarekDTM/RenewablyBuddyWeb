"use client"

import { useMemo } from "react"
import { Link as NextLink } from "@/i18n/navigation"
import { useI18n } from "@/i18n/I18nProvider"
import { Button, Field, Input, Link, Stack, Text } from "@chakra-ui/react"
import { type SubmitHandler, useForm } from "react-hook-form"

import AuthLayout from "@/components/auth/AuthLayout"
import FormAlert from "@/components/ui/FormAlert"
import { useRequestPasswordReset } from "@/hooks/api/useAuth"
import { useYupValidationResolver } from "@/hooks/api/useYupValidation"
import { authSchemas, type EmailForm } from "@/helpers/auth/schema"
import { errorMessage } from "@/network/responses"

export default function ForgotPasswordPage() {
  const { t } = useI18n()
  const schema = useMemo(() => authSchemas(t.validation).email, [t])
  const resolver = useYupValidationResolver(schema)
  const { register, handleSubmit, formState: { errors } } = useForm<EmailForm>({ resolver })
  const request = useRequestPasswordReset()

  const onSubmit: SubmitHandler<EmailForm> = ({ email }) => request.mutate(email.trim())

  return (
    <AuthLayout title={t.forgot.title} subtitle={t.forgot.subtitle}>
      {request.isSuccess ? (
        <FormAlert status="success">{t.forgot.sent}</FormAlert>
      ) : (
        <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Stack gap={5}>
            <Field.Root invalid={Boolean(errors.email)}>
              <Field.Label>{t.common.emailAddress}</Field.Label>
              <Input type="email" dir="ltr" autoComplete="email" placeholder={t.common.emailPlaceholder} {...register("email")} />
              <Field.ErrorText>{errors.email?.message}</Field.ErrorText>
            </Field.Root>
            <FormAlert status="error">{request.error ? errorMessage(request.error, t) : undefined}</FormAlert>
            <Button type="submit" colorPalette="brand" size="lg" loading={request.isPending}>
              {t.forgot.send}
            </Button>
          </Stack>
        </form>
      )}
      <Text textAlign="center" fontSize="sm">
        <Link asChild color="brand.700">
          <NextLink href="/login">{t.common.backToSignIn}</NextLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
