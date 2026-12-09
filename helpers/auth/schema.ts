import * as yup from 'yup'
import type { Dictionary } from '../../i18n/dictionaries/en'

export type SignupForm = {
  name: string
  email: string
  password: string
  confirmPassword: string
}

export type LoginForm = {
  email: string
  password: string
}

export type EmailForm = {
  email: string
}

export type ResetPasswordForm = {
  password: string
  confirmPassword: string
}

/** Form schemas with messages in the page's language. */
export function authSchemas(v: Dictionary['validation']) {
  // The API accepts 8–72 bytes (bcrypt's limit); the extra rules here are
  // only for the web app.
  const newPassword = yup
    .string()
    .required(v.passwordRequired)
    .min(8, v.passwordMin)
    .max(72, v.passwordMax)
    .matches(/[a-zA-Z]/, v.passwordLetter)
    .matches(/[0-9]/, v.passwordNumber)
    .matches(/[^a-zA-Z0-9]/, v.passwordSpecial)

  const email = yup.string().trim().required(v.emailRequired).email(v.emailInvalid)
  const confirm = yup
    .string()
    .required(v.confirmRequired)
    .oneOf([yup.ref('password')], v.passwordsDiffer)

  return {
    signup: yup.object().shape({
      name: yup.string().trim().required(v.nameRequired).min(2, v.nameMin),
      email,
      password: newPassword,
      confirmPassword: confirm,
    }),
    login: yup.object().shape({
      email,
      password: yup.string().required(v.passwordRequired),
    }),
    email: yup.object().shape({ email }),
    resetPassword: yup.object().shape({
      password: newPassword,
      confirmPassword: confirm,
    }),
  }
}
