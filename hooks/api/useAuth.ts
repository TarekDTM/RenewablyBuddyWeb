import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../network/client'
import type { User } from '../../network/types'
import { useSession, useSignedIn } from '../../lib/session'

export const authKeys = {
  me: ['me'] as const,
}

/** The signed-in user. Disabled while signed out. */
export function useCurrentUser() {
  const signedIn = useSignedIn()
  return useQuery({
    // Signing in or out clears the whole cache, so the key needs no token.
    queryKey: authKeys.me,
    queryFn: async () => (await api<{ user: User }>('users/me')).user,
    enabled: signedIn,
    staleTime: 60 * 1000,
  })
}

export function useLogin() {
  const setSession = useSession((s) => s.setSession)
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (credentials: { email: string; password: string }) =>
      // The API keeps the token in an httpOnly cookie and returns its expiry.
      api<{ data: { expiry: string } }>('tokens/authentication', {
        method: 'POST',
        body: { ...credentials, session: 'cookie' },
        auth: false,
      }),
    onSuccess: ({ data }) => {
      queryClient.clear()
      setSession(data.expiry)
    },
  })
}

export function useLogout() {
  const clear = useSession((s) => s.clear)
  const queryClient = useQueryClient()
  return useMutation({
    // Signing out locally must work even if the server is unreachable.
    mutationFn: () => api<unknown>('tokens/authentication', { method: 'DELETE' }).catch(() => undefined),
    onSettled: () => {
      clear()
      queryClient.clear()
    },
  })
}

export function useSignup() {
  return useMutation({
    mutationFn: (input: { name: string; email: string; password: string }) =>
      api<{ user: User }>('users', { method: 'POST', body: input, auth: false }),
  })
}

export function useActivate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (token: string) =>
      api<{ user: User }>('users/activated', { method: 'PUT', body: { token }, auth: false }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: authKeys.me }),
  })
}

export function useResendActivation() {
  return useMutation({
    mutationFn: (email: string) =>
      api<{ message: string }>('tokens/activation', { method: 'POST', body: { email }, auth: false }),
  })
}

export function useRequestPasswordReset() {
  return useMutation({
    mutationFn: (email: string) =>
      api<{ message: string }>('tokens/password-reset', { method: 'POST', body: { email }, auth: false }),
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: (input: { token: string; password: string }) =>
      api<{ message: string }>('users/password', { method: 'PUT', body: input, auth: false }),
  })
}
