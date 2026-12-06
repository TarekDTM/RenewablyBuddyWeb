import * as yup from 'yup'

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

// The API accepts 8–72 bytes (bcrypt's limit); the extra rules here are
// only for the web app.
const newPassword = yup
  .string()
  .required('Password is required')
  .min(8, 'Be at least 8 characters long')
  .max(72, 'Be at most 72 characters long')
  .matches(/[a-zA-Z]/, 'Contain at least one letter')
  .matches(/[0-9]/, 'Contain at least one number')
  .matches(/[^a-zA-Z0-9]/, 'Contain at least one special character')

const email = yup.string().trim().required('Email is required').email('Please enter a valid email')

export const signupSchema = yup.object().shape({
  name: yup.string().trim().required('Name is required').min(2, 'Name must be at least 2 characters long'),
  email,
  password: newPassword,
  confirmPassword: yup
    .string()
    .required('Please confirm your password')
    .oneOf([yup.ref('password')], 'Passwords do not match'),
})

export const loginSchema = yup.object().shape({
  email,
  password: yup.string().required('Password is required'),
})

export const emailSchema = yup.object().shape({ email })

export const resetPasswordSchema = yup.object().shape({
  password: newPassword,
  confirmPassword: yup
    .string()
    .required('Please confirm your password')
    .oneOf([yup.ref('password')], 'Passwords do not match'),
})
