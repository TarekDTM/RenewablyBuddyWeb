// The public demo's sign-in, shown on the sign-in page. Both are build-time
// settings (see the Dockerfile); without them there is no demo box.
const email = process.env.NEXT_PUBLIC_DEMO_EMAIL?.trim()
const password = process.env.NEXT_PUBLIC_DEMO_PASSWORD?.trim()

export const DEMO_ACCOUNT = email && password ? { email, password } : null
