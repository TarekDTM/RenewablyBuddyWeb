"use client"

import { Link as NextLink } from "@/i18n/navigation"
import { useI18n } from "@/i18n/I18nProvider"
import { useSearchParams } from "next/navigation"
import { useEffect, useRef, useState, type FormEvent } from "react"
import { Button, Field, Input, Link, Separator, Stack, Text } from "@chakra-ui/react"

import AuthLayout from "@/components/auth/AuthLayout"
import FormAlert from "@/components/ui/FormAlert"
import { useActivate, useResendActivation } from "@/hooks/api/useAuth"
import { ApiError, errorMessage } from "@/network/responses"

const TOKEN_LENGTH = 26

export default function ActivateUI() {
  const searchParams = useSearchParams()
  const linkToken = (searchParams.get("token") ?? "").trim().toUpperCase()
  const activate = useActivate()
  const resend = useResendActivation()
  const [code, setCode] = useState(linkToken)
  const [email, setEmail] = useState("")
  const submittedLink = useRef(false)
  const { t } = useI18n()

  // Opening the emailed link activates straight away (once, even in Strict Mode).
  useEffect(() => {
    if (linkToken.length === TOKEN_LENGTH && !submittedLink.current) {
      submittedLink.current = true
      activate.mutate(linkToken)
    }
  }, [linkToken, activate])

  if (activate.isSuccess) {
    return (
      <AuthLayout title={t.activate.doneTitle} subtitle={t.activate.doneSubtitle}>
        <Button asChild colorPalette="brand" size="lg">
          <NextLink href="/dashboard">{t.common.continue}</NextLink>
        </Button>
      </AuthLayout>
    )
  }

  const activationError =
    activate.error instanceof ApiError && activate.error.status === 422
      ? t.activate.invalidLink
      : activate.error
        ? errorMessage(activate.error, t)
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
    <AuthLayout title={t.activate.title} subtitle={t.activate.subtitle}>
      <form method="post" onSubmit={submitCode}>
        <Stack gap={4}>
          <Field.Root>
            <Field.Label>{t.activate.code}</Field.Label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder={t.activate.codePlaceholder}
              dir="ltr"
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
            {t.activate.activate}
          </Button>
        </Stack>
      </form>

      <Separator />

      <form method="post" onSubmit={submitResend}>
        <Stack gap={4}>
          <Field.Root>
            <Field.Label>{t.activate.resendLabel}</Field.Label>
            <Input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t.common.emailPlaceholder} />
          </Field.Root>
          <FormAlert status="success">{resend.isSuccess ? t.activate.newOnItsWay : undefined}</FormAlert>
          <FormAlert status="error">{resend.error ? errorMessage(resend.error, t) : undefined}</FormAlert>
          <Button type="submit" variant="outline" loading={resend.isPending} disabled={!email.trim()}>
            {t.activate.resend}
          </Button>
        </Stack>
      </form>

      <Text textAlign="center" fontSize="sm">
        <Link asChild color="brand.700">
          <NextLink href="/login">{t.common.backToSignIn}</NextLink>
        </Link>
      </Text>
    </AuthLayout>
  )
}
