"use client"

import NextLink from "next/link"
import { useSearchParams } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Button, Field, Input, Link, Separator, Stack, Text } from "@chakra-ui/react"

import AuthLayout from "../../components/auth/AuthLayout"
import FormAlert from "../../components/ui/FormAlert"
import { useActivate, useResendActivation } from "../../hooks/api/useAuth"
import { ApiError, errorMessage } from "../../network/responses"

const TOKEN_LENGTH = 26

export default function ActivateUI() {
  const searchParams = useSearchParams()
  const linkToken = (searchParams.get("token") ?? "").trim().toUpperCase()
  const activate = useActivate()
  const resend = useResendActivation()
  const [code, setCode] = useState(linkToken)
  const [email, setEmail] = useState("")
  const submittedLink = useRef(false)

  // Opening the emailed link activates straight away (once, even in Strict Mode).
  useEffect(() => {
    if (linkToken.length === TOKEN_LENGTH && !submittedLink.current) {
      submittedLink.current = true
      activate.mutate(linkToken)
    }
  }, [linkToken, activate])

  if (activate.isSuccess) {
    return (
      <AuthLayout title="Your account is active" subtitle="Thanks for confirming your email. You can now sign in.">
        <Button asChild colorPalette="brand" size="lg">
          <NextLink href="/dashboard">Continue</NextLink>
        </Button>
      </AuthLayout>
    )
  }

  const activationError =
    activate.error instanceof ApiError && activate.error.status === 422
      ? "This activation link is invalid or has expired. Request a new one below."
      : activate.error
        ? errorMessage(activate.error)
        : undefined

  const submitCode = (e: FormEvent) => {
    e.preventDefault()
    activate.mutate(code.trim().toUpperCase())
  }
  const submitResend = (e: FormEvent) => {
    e.preventDefault()
    if (email.trim()) resend.mutate(email.trim())
  }

  return (
    <AuthLayout title="Activate your account" subtitle="Enter the code from your welcome email, or ask for a new one.">
      <form method="post" onSubmit={submitCode}>
        <Stack gap={4}>
          <Field.Root>
            <Field.Label>Activation code</Field.Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="26-character code"
              fontFamily="mono"
              autoComplete="one-time-code"
              maxLength={TOKEN_LENGTH + 4}
            />
          </Field.Root>
          <FormAlert status="error">{activationError}</FormAlert>
          <Button
            type="submit"
            colorPalette="brand"
            loading={activate.isPending}
            disabled={code.trim().length !== TOKEN_LENGTH}
          >
            Activate
          </Button>
        </Stack>
      </form>

      <Separator />

      <form method="post" onSubmit={submitResend}>
        <Stack gap={4}>
          <Field.Root>
            <Field.Label>Send me a new activation email</Field.Label>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
          </Field.Root>
          <FormAlert status="success">{resend.isSuccess ? resend.data.message : undefined}</FormAlert>
          <FormAlert status="error">{resend.error ? errorMessage(resend.error) : undefined}</FormAlert>
          <Button type="submit" variant="outline" loading={resend.isPending} disabled={!email.trim()}>
            Resend email
          </Button>
        </Stack>
      </form>

      <Text textAlign="center" fontSize="sm">
        <Link asChild color="brand.700">
          <NextLink href="/login">Back to sign in</NextLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
