"use client"

import NextLink from "next/link"
import { Button, Field, Input, Link, Stack, Text } from "@chakra-ui/react"
import { type SubmitHandler, useForm } from "react-hook-form"

import AuthLayout from "../../auth/AuthLayout"
import FormAlert from "../../ui/FormAlert"
import { PasswordInput } from "../../ui/password-input"
import { useSignup } from "../../../hooks/api/useAuth"
import { useYupValidationResolver } from "../../../hooks/api/useYupValidation"
import { type SignupForm, signupSchema } from "../../../helpers/auth/schema"
import { ApiError, errorMessage } from "../../../network/responses"

export default function SignUpUI() {
  const resolver = useYupValidationResolver(signupSchema)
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
              if (message) setError(field, { message })
            }
          }
        },
      },
    )
  }

  if (signup.isSuccess) {
    return (
      <AuthLayout
        title="Check your email"
        subtitle={
          <>
            We sent an activation link to <b>{signup.data.user.email}</b>. Open it to activate your account, then sign
            in.
          </>
        }
      >
        <Button asChild colorPalette="brand" size="lg">
          <NextLink href="/login">Go to sign in</NextLink>
        </Button>
        <Text fontSize="sm" color="app.muted">
          {"No email after a few minutes? Check your spam folder, or "}
          <Link asChild color="brand.700">
            <NextLink href="/activate">request a new link</NextLink>
          </Link>
          .
        </Text>
      </AuthLayout>
    )
  }

  const fieldErrorShown = signup.error instanceof ApiError && Object.keys(signup.error.fieldErrors).length > 0

  return (
    <AuthLayout title="Create your account" subtitle="Get your free personalised solar plan in under 5 minutes.">
      <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Stack gap={5}>
          <Field.Root invalid={Boolean(errors.name)}>
            <Field.Label>Name</Field.Label>
            <Input autoComplete="name" placeholder="Your name" {...register("name")} />
            <Field.ErrorText>{errors.name?.message}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(errors.email)}>
            <Field.Label>Email address</Field.Label>
            <Input type="email" autoComplete="email" placeholder="you@example.com" {...register("email")} />
            <Field.ErrorText>{errors.email?.message}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(errors.password)}>
            <Field.Label>Password</Field.Label>
            <PasswordInput autoComplete="new-password" placeholder="At least 8 characters" {...register("password")} />
            <Field.ErrorText>{errors.password?.message}</Field.ErrorText>
          </Field.Root>
          <Field.Root invalid={Boolean(errors.confirmPassword)}>
            <Field.Label>Confirm password</Field.Label>
            <PasswordInput autoComplete="new-password" placeholder="Repeat your password" {...register("confirmPassword")} />
            <Field.ErrorText>{errors.confirmPassword?.message}</Field.ErrorText>
          </Field.Root>

          <FormAlert status="error">{signup.error && !fieldErrorShown ? errorMessage(signup.error) : undefined}</FormAlert>

          <Button type="submit" colorPalette="brand" size="lg" loading={signup.isPending}>
            Create account
          </Button>
        </Stack>
      </form>
      <Text textAlign="center" fontSize="sm">
        {"Already have an account? "}
        <Link asChild color="brand.700" fontWeight="medium">
          <NextLink href="/login">Sign in</NextLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
