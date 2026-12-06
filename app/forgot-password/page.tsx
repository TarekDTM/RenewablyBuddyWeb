"use client"

import NextLink from "next/link"
import { Button, Field, Input, Link, Stack, Text } from "@chakra-ui/react"
import { type SubmitHandler, useForm } from "react-hook-form"

import AuthLayout from "../../components/auth/AuthLayout"
import FormAlert from "../../components/ui/FormAlert"
import { useRequestPasswordReset } from "../../hooks/api/useAuth"
import { useYupValidationResolver } from "../../hooks/api/useYupValidation"
import { type EmailForm, emailSchema } from "../../helpers/auth/schema"
import { errorMessage } from "../../network/responses"

export default function ForgotPasswordPage() {
  const resolver = useYupValidationResolver(emailSchema)
  const { register, handleSubmit, formState: { errors } } = useForm<EmailForm>({ resolver })
  const request = useRequestPasswordReset()

  const onSubmit: SubmitHandler<EmailForm> = ({ email }) => request.mutate(email.trim())

  return (
    <AuthLayout title="Reset your password" subtitle="We'll email you a link to choose a new password.">
      {request.isSuccess ? (
        <FormAlert status="success">{request.data.message}</FormAlert>
      ) : (
        <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
          <Stack gap={5}>
            <Field.Root invalid={Boolean(errors.email)}>
              <Field.Label>Email address</Field.Label>
              <Input type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />
              <Field.ErrorText>{errors.email?.message}</Field.ErrorText>
            </Field.Root>
            <FormAlert status="error">{request.error ? errorMessage(request.error) : undefined}</FormAlert>
            <Button type="submit" colorPalette="brand" size="lg" loading={request.isPending}>
              Send reset link
            </Button>
          </Stack>
        </form>
      )}
      <Text textAlign="center" fontSize="sm">
        <Link asChild color="brand.700">
          <NextLink href="/login">Back to sign in</NextLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
