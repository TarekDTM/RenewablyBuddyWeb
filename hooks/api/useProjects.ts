import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../network/client'
import type {
  Device,
  HealthReport,
  LatestReading,
  PageMetadata,
  Project,
  ProjectInput,
  SavingsReport,
  SolarEstimate,
  TariffQuote,
  TariffScheme,
  TelemetryPoint,
} from '../../network/types'

export const projectKeys = {
  all: ['projects'] as const,
  list: () => [...projectKeys.all, 'list'] as const,
  detail: (id: number) => [...projectKeys.all, id] as const,
  devices: (id: number) => [...projectKeys.all, id, 'devices'] as const,
  telemetry: (id: number, resolution: string) => [...projectKeys.all, id, 'telemetry', resolution] as const,
  latest: (id: number) => [...projectKeys.all, id, 'latest'] as const,
  savings: (id: number, from: string, to: string, tz: string) =>
    [...projectKeys.all, id, 'savings', from, to, tz] as const,
}

/**
 * Expected solar output at a location, from PVGIS via the API. Coordinates
 * are rounded like the server's cache (0.01 degrees), so nearby points share
 * one request. Pass enabled=false to hold off while the user is still typing.
 */
export function useSolarEstimate(latitude: number | null, longitude: number | null, enabled = true) {
  const inRange = (v: number | null, limit: number): v is number =>
    v !== null && Number.isFinite(v) && Math.abs(v) <= limit
  const valid = inRange(latitude, 90) && inRange(longitude, 180)
  const lat = valid ? Math.round((latitude as number) * 100) / 100 : null
  const lon = valid ? Math.round((longitude as number) * 100) / 100 : null
  return useQuery({
    queryKey: ['solar-estimate', lat, lon],
    queryFn: async () =>
      (await api<{ data: SolarEstimate }>(`solar-estimate?latitude=${lat}&longitude=${lon}`)).data,
    enabled: enabled && valid,
    // A typical-year estimate doesn't change.
    staleTime: Infinity,
    gcTime: 24 * 60 * 60 * 1000,
  })
}

export const tariffKeys = {
  all: ['tariff-schemes'] as const,
}

export function useProjects() {
  return useQuery({
    queryKey: projectKeys.list(),
    queryFn: () => api<{ data: Project[]; metadata: PageMetadata }>('projects?page_size=100&sort=-created_at'),
  })
}

export function useProject(id: number) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: projectKeys.detail(id),
    queryFn: async () => (await api<{ data: Project }>(`projects/${id}`)).data,
    enabled: Number.isInteger(id) && id > 0,
    // Opening a project from the list shows it at once while the fresh
    // copy loads; the title can then morph straight into the heading.
    placeholderData: () =>
      queryClient
        .getQueryData<{ data: Project[] }>(projectKeys.list())
        ?.data.find((p) => p.id === id),
  })
}

export function useCreateProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: ProjectInput) =>
      (await api<{ data: Project }>('projects', { method: 'POST', body: input })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectKeys.list() }),
  })
}

export function useUpdateProject(id: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: ProjectInput) =>
      (await api<{ data: Project }>(`projects/${id}`, { method: 'PATCH', body: input })).data,
    onSuccess: (project) => {
      queryClient.setQueryData(projectKeys.detail(id), project)
      queryClient.invalidateQueries({ queryKey: projectKeys.list() })
      // Tariff changes alter the savings figures.
      queryClient.invalidateQueries({ queryKey: [...projectKeys.all, id, 'savings'] })
    },
  })
}

export function useDeleteProject() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<unknown>(`projects/${id}`, { method: 'DELETE' }),
    // The open project page navigates away itself; removing its query here
    // would flash a "not found" before it does. Revisiting refetches (404).
    onSuccess: (_data, id) => {
      queryClient.invalidateQueries({ queryKey: projectKeys.detail(id), refetchType: 'none' })
      queryClient.invalidateQueries({ queryKey: projectKeys.list() })
    },
  })
}

/**
 * The monthly kWh behind the project's monthly bill, worked out by the API
 * with its tariff (POST /tariff-quote): undefined while loading, null when
 * the project has no usable tariff.
 */
export function useMonthlyKWhFromBill(
  project: Pick<Project, 'monthly_bill' | 'tariff_scheme_id' | 'flat_electricity_rate'>,
) {
  const tariff =
    project.tariff_scheme_id !== null
      ? { scheme_id: project.tariff_scheme_id }
      : project.flat_electricity_rate !== null && Number(project.flat_electricity_rate) > 0
        ? { flat_rate: project.flat_electricity_rate }
        : null
  return useQuery({
    queryKey: ['tariff-quote', tariff, project.monthly_bill],
    queryFn: async () => {
      const { data } = await api<{ data: TariffQuote }>('tariff-quote', {
        method: 'POST',
        body: { ...tariff, bills: [project.monthly_bill] },
      })
      const kwh = data.bills[0]?.kwh
      return kwh == null ? null : Number(kwh)
    },
    enabled: tariff !== null,
    staleTime: 10 * 60 * 1000,
  })
}

export function useTariffSchemes() {
  return useQuery({
    queryKey: tariffKeys.all,
    queryFn: async () => (await api<{ data: TariffScheme[] }>('tariff-schemes')).data,
    staleTime: 10 * 60 * 1000,
  })
}

export function useDevices(projectId: number) {
  return useQuery({
    queryKey: projectKeys.devices(projectId),
    queryFn: async () => (await api<{ data: Device[] }>(`projects/${projectId}/devices`)).data,
  })
}

/** Creating a device or rotating its key returns the key exactly once. */
export interface DeviceWithKey {
  data: Device
  api_key: string
}

export function useCreateDevice(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: { device_uid: string; name?: string }) =>
      api<DeviceWithKey>(`projects/${projectId}/devices`, { method: 'POST', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectKeys.devices(projectId) }),
  })
}

export function useUpdateDevice(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...input }: { id: number; name?: string | null; is_active?: boolean }) =>
      api<{ data: Device }>(`projects/${projectId}/devices/${id}`, { method: 'PATCH', body: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: projectKeys.devices(projectId) }),
  })
}

export function useRotateDeviceKey(projectId: number) {
  return useMutation({
    mutationFn: (id: number) => api<DeviceWithKey>(`projects/${projectId}/devices/${id}/key`, { method: 'POST' }),
  })
}

export function useDeleteDevice(projectId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => api<unknown>(`projects/${projectId}/devices/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [...projectKeys.all, projectId] }),
  })
}

const MINUTE = 60 * 1000

export function useTelemetry(projectId: number, resolution: '5min' | 'hour') {
  return useQuery({
    queryKey: projectKeys.telemetry(projectId, resolution),
    queryFn: async () =>
      (await api<{ data: TelemetryPoint[] }>(`projects/${projectId}/telemetry?resolution=${resolution}`)).data,
    refetchInterval: resolution === '5min' ? 5 * MINUTE : 30 * MINUTE,
    placeholderData: keepPreviousData,
  })
}

export function useLatestTelemetry(projectId: number) {
  return useQuery({
    queryKey: projectKeys.latest(projectId),
    queryFn: async () => (await api<{ data: LatestReading[] }>(`projects/${projectId}/telemetry/latest`)).data,
    refetchInterval: MINUTE,
  })
}

/** Panel health over the last `days` local days (1–14). */
export function useProjectHealth(projectId: number, days: number) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  return useQuery({
    queryKey: [...projectKeys.all, projectId, 'health', days, tz] as const,
    queryFn: async () =>
      (await api<{ data: HealthReport }>(`projects/${projectId}/health?days=${days}&tz=${encodeURIComponent(tz)}`))
        .data,
    staleTime: 10 * MINUTE,
    refetchInterval: 30 * MINUTE,
    placeholderData: keepPreviousData,
  })
}

/** Savings per month from `from` to `to` (YYYY-MM, inclusive). */
export function useSavings(projectId: number, from: string, to: string) {
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  return useQuery({
    queryKey: projectKeys.savings(projectId, from, to, tz),
    queryFn: async () =>
      (
        await api<{ data: SavingsReport }>(
          `projects/${projectId}/savings?from=${from}&to=${to}&tz=${encodeURIComponent(tz)}`,
        )
      ).data,
    staleTime: 15 * MINUTE,
  })
}
