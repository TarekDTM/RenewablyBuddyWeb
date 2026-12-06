"use client"

import NextLink from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Button, Field, Input, Link, Stack, Text } from "@chakra-ui/react"
import { type SubmitHandler, useForm } from "react-hook-form"

import AuthLayout from "../../auth/AuthLayout"
import FormAlert from "../../ui/FormAlert"
import { PasswordInput } from "../../ui/password-input"
import { useLogin } from "../../../hooks/api/useAuth"
import { useYupValidationResolver } from "../../../hooks/api/useYupValidation"
import { type LoginForm, loginSchema } from "../../../helpers/auth/schema"
import { ApiError, errorMessage } from "../../../network/responses"
import { safeRedirect } from "../../../lib/safeRedirect"

export default function LoginUI() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const next = safeRedirect(searchParams.get("next"))

  const resolver = useYupValidationResolver(loginSchema)
  const { register, handleSubmit, formState: { errors } } = useForm<LoginForm>({ resolver })
  const login = useLogin()

  const onSubmit: SubmitHandler<LoginForm> = (values) => {
    login.mutate(
      { email: values.email.trim(), password: values.password },
      { onSuccess: () => router.replace(next) },
    )
  }

  const failure =
    login.error instanceof ApiError && login.error.status === 401
      ? "That email and password don't match an account."
      : login.error
        ? errorMessage(login.error)
        : undefined

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to see your projects and savings.">
      <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={5}>
          <Field.Root invalid={Boolean(errors.email)}>
            <Field.Label>Email address</Field.Label>
            <Input type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />
            <Field.ErrorText>{errors.email?.message}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(errors.password)}>
            <Field.Label>Password</Field.Label>
            <PasswordInput autoComplete="current-password" placeholder="Password" {...register("password")} />
            <Field.ErrorText>{errors.password?.message}</Field.ErrorText>
          </Field.Root>
          <Link asChild alignSelf="flex-end" fontSize="sm" color="brand.700">
            <NextLink href="/forgot-password">Forgot your password?</NextLink>
          </Link>

          <FormAlert status="error">{failure}</FormAlert>

          <Button type="submit" colorPalette="brand" size="lg" loading={login.isPending}>
            Sign in
          </Button>
        </Stack>
      </form>
      <Text textAlign="center" fontSize="sm">
        {"Don't have an account? "}
        <Link asChild color="brand.700" fontWeight="medium">
          <NextLink href="/signup">Create one free</NextLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
