import type {
  AnalyticsSummary,
  AuditLog,
  AutocompleteItem,
  CSVImportReport,
  Department,
  Employee,
  EmployeePayload,
  ForgotPasswordResponse,
  JobRole,
  MoreModuleInfo,
  PaginatedResponse,
  ParsedFilterResponse,
  Skill,
  SubscriptionPlan,
  SystemStats,
  TokenResponse,
  UploadedImage,
  User,
  UserRole,
  UserSubscription,
} from '@/types/api'

const configuredBase = import.meta.env.VITE_API_BASE_URL?.trim().replace(/\/+$/, '')
const API_BASE = configuredBase ? `${configuredBase}/api/v1` : '/api/v1'

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let inflightRefresh: Promise<boolean> | null = null

async function tryRefreshSession(): Promise<boolean> {
  if (!inflightRefresh) {
    inflightRefresh = fetch(`${API_BASE}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        inflightRefresh = null
      })
  }
  return inflightRefresh
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  { allowRefresh = true }: { allowRefresh?: boolean } = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers,
    credentials: 'include',
  })

  if (
    response.status === 401 &&
    allowRefresh &&
    !path.startsWith('/auth/login') &&
    !path.startsWith('/auth/admin/login') &&
    !path.startsWith('/auth/register') &&
    !path.startsWith('/auth/refresh')
  ) {
    const refreshed = await tryRefreshSession()
    if (refreshed) {
      return request<T>(path, init, { allowRefresh: false })
    }
  }

  if (response.status === 204) {
    return undefined as T
  }

  const contentType = response.headers.get('content-type') ?? ''
  const isJson = contentType.includes('application/json')
  const payload = isJson ? await response.json() : await response.text()

  if (!response.ok) {
    const message =
      isJson && payload && typeof payload === 'object' && 'detail' in payload
        ? Array.isArray(payload.detail)
          ? payload.detail.map((e: { msg?: string }) => e.msg ?? 'Validation error').join(', ')
          : String(payload.detail)
        : typeof payload === 'string' && payload
          ? payload
          : `Request failed with status ${response.status}`
    throw new ApiError(message, response.status)
  }

  return payload as T
}

function buildQuery(params: Record<string, string | number | boolean | undefined | null>): string {
  const sp = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      sp.set(key, String(value))
    }
  }
  const qs = sp.toString()
  return qs ? `?${qs}` : ''
}

export const api = {
  auth: {
    me: () => request<User>('/auth/me'),
    login: (email: string, password: string) =>
      request<TokenResponse>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    adminLogin: (email: string, password: string) =>
      request<TokenResponse>('/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }),
    register: (full_name: string, email: string, password: string) =>
      request<TokenResponse>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ full_name, email, password }),
      }),
    refresh: () => request<TokenResponse>('/auth/refresh', { method: 'POST' }, { allowRefresh: false }),
    logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),
    forgotPassword: (email: string) =>
      request<ForgotPasswordResponse>('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      }),
    resetPassword: (token: string, new_password: string) =>
      request<{ message: string }>('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, new_password }),
      }),
  },
  analytics: {
    summary: () => request<AnalyticsSummary>('/analytics/summary'),
  },
  departments: {
    list: () => request<Department[]>('/departments'),
    create: (data: { name: string; code: string; description?: string; is_active?: boolean }) =>
      request<Department>('/departments', { method: 'POST', body: JSON.stringify(data) }),
    update: (
      id: string,
      data: Partial<{ name: string; code: string; description: string | null; is_active: boolean }>,
    ) => request<Department>(`/departments/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/departments/${id}`, { method: 'DELETE' }),
  },
  roles: {
    list: (departmentId?: string) =>
      request<JobRole[]>(`/roles${buildQuery({ department_id: departmentId })}`),
    create: (data: {
      title: string
      code: string
      level: string
      description?: string
      department_id?: string | null
    }) => request<JobRole>('/roles', { method: 'POST', body: JSON.stringify(data) }),
    update: (
      id: string,
      data: Partial<{
        title: string
        code: string
        level: string
        description: string | null
        department_id: string | null
      }>,
    ) => request<JobRole>(`/roles/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/roles/${id}`, { method: 'DELETE' }),
  },
  skills: {
    list: (search?: string) => request<Skill[]>(`/skills${buildQuery({ search })}`),
  },
  employees: {
    list: (params: {
      search?: string
      department_id?: string
      role_id?: string
      status?: string
      employment_type?: string
      country?: string
      city?: string
      skill?: string
      sort_by?: string
      sort_dir?: 'asc' | 'desc'
      page?: number
      page_size?: number
    }) => request<PaginatedResponse<Employee>>(`/employees${buildQuery(params)}`),
    get: (id: string) => request<Employee>(`/employees/${id}`),
    create: (data: EmployeePayload) =>
      request<Employee>('/employees', { method: 'POST', body: JSON.stringify(data) }),
    update: (id: string, data: Partial<EmployeePayload>) =>
      request<Employee>(`/employees/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    remove: (id: string) => request<void>(`/employees/${id}`, { method: 'DELETE' }),
    restore: (id: string) => request<Employee>(`/employees/${id}/restore`, { method: 'POST' }),
    parseQuery: (query: string) =>
      request<ParsedFilterResponse>('/employees/parse-query', {
        method: 'POST',
        body: JSON.stringify({ query }),
      }),
    importCsv: (file: File) => {
      const form = new FormData()
      form.append('file', file)
      return request<CSVImportReport>('/employees/import', { method: 'POST', body: form })
    },
    exportUrl: (params: {
      search?: string
      department_id?: string
      status?: string
      employment_type?: string
      city?: string
      skill?: string
    }) => `${API_BASE}/employees/export${buildQuery(params)}`,
  },
  more: {
    modules: () => request<MoreModuleInfo[]>('/more/modules'),
    autocomplete: (q: string, scope = 'all') =>
      request<AutocompleteItem[]>(`/more/autocomplete${buildQuery({ q, scope })}`),
    images: () => request<UploadedImage[]>('/more/images'),
    uploadImage: (file: File, caption?: string) => {
      const form = new FormData()
      form.append('file', file)
      if (caption) form.append('caption', caption)
      return request<UploadedImage>('/more/images', { method: 'POST', body: form })
    },
    deleteImage: (id: string) => request<void>(`/more/images/${id}`, { method: 'DELETE' }),
  },
  subscriptions: {
    plans: () => request<SubscriptionPlan[]>('/subscriptions/plans'),
    current: () => request<UserSubscription>('/subscriptions/current'),
    change: (plan_code: string) =>
      request<UserSubscription>('/subscriptions/change', {
        method: 'POST',
        body: JSON.stringify({ plan_code }),
      }),
  },
  admin: {
    users: (search?: string) => request<User[]>(`/admin/users${buildQuery({ search })}`),
    updateUser: (
      id: string,
      data: Partial<{ role: UserRole; is_active: boolean; full_name: string }>,
    ) => request<User>(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(data) }),
    auditLogs: (params: {
      search?: string
      action?: string
      entity_type?: string
      page?: number
      page_size?: number
    }) => request<PaginatedResponse<AuditLog>>(`/admin/audit-logs${buildQuery(params)}`),
    stats: () => request<SystemStats>('/admin/stats'),
  },
}
