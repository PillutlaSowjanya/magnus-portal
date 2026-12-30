export type UserRole = 'admin' | 'hr' | 'employee'
export type EmploymentStatus = 'active' | 'onboarding' | 'on_leave' | 'inactive'
export type EmploymentType = 'full_time' | 'part_time' | 'contract' | 'intern'
export type Gender = 'male' | 'female' | 'non_binary' | 'prefer_not_to_say'

export interface User {
  id: string
  email: string
  full_name: string
  role: UserRole
  is_active: boolean
  last_login_at: string | null
  created_at: string
  updated_at: string
}

export interface TokenResponse {
  access_token: string
  refresh_token: string
  token_type: string
  expires_at: string
  user: User
}

export interface ForgotPasswordResponse {
  message: string
  dev_reset_token: string | null
}

export interface Department {
  id: string
  name: string
  code: string
  description: string | null
  is_active: boolean
  employee_count: number
  created_at: string
  updated_at: string
}

export interface JobRole {
  id: string
  title: string
  code: string
  level: string
  description: string | null
  department_id: string | null
  department_name: string | null
  employee_count: number
  created_at: string
  updated_at: string
}

export interface Skill {
  id: string
  name: string
  category: string
  employee_count: number
}

export interface Employee {
  id: string
  employee_code: string
  first_name: string
  last_name: string
  full_name: string
  email: string
  mobile: string
  date_of_birth: string | null
  gender: Gender
  address: string | null
  country: string
  city: string
  status: EmploymentStatus
  employment_type: EmploymentType
  hire_date: string
  salary: string
  skills: string[]
  notes: string | null
  department_id: string | null
  department_name: string | null
  role_id: string | null
  role_title: string | null
  manager_id: string | null
  manager_name: string | null
  deleted_at: string | null
  created_at: string
  updated_at: string
}

export interface EmployeePayload {
  employee_code?: string
  first_name: string
  last_name: string
  email: string
  mobile: string
  date_of_birth?: string | null
  gender: Gender
  address?: string | null
  country: string
  city: string
  status: EmploymentStatus
  employment_type: EmploymentType
  hire_date: string
  salary: number | string
  skills: string[]
  notes?: string | null
  department_id?: string | null
  role_id?: string | null
  manager_id?: string | null
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  page_size: number
  total_pages: number
}

export interface ParsedFilterResponse {
  raw_query: string
  search: string | null
  status: EmploymentStatus | null
  employment_type: EmploymentType | null
  department_name: string | null
  department_id: string | null
  country: string | null
  city: string | null
  skill: string | null
  explanation: string[]
}

export interface CSVImportReport {
  total_rows: number
  imported_count: number
  skipped_count: number
  errors: Array<{ row_number: number; email: string | null; error: string }>
}

export interface AuditLog {
  id: string
  actor_email: string
  action: string
  entity_type: string
  entity_id: string | null
  details: Record<string, unknown>
  ip_address: string | null
  created_at: string
}

export interface SkillDistributionItem {
  skill: string
  category: string
  count: number
}

export interface AnalyticsSummary {
  total_employees: number
  active_employees: number
  onboarding_employees: number
  on_leave_employees: number
  inactive_employees: number
  total_departments: number
  total_roles: number
  total_skills: number
  average_salary: string
  department_headcount: Array<{
    department_id: string | null
    department_name: string
    count: number
  }>
  status_breakdown: Array<{ status: EmploymentStatus; count: number }>
  top_skills: SkillDistributionItem[]
  recent_hires: Employee[]
  recent_activity: AuditLog[]
}

export interface AutocompleteItem {
  label: string
  value: string
  category: string
  subtitle: string | null
}

export interface UploadedImage {
  id: string
  filename: string
  content_type: string
  size_bytes: number
  caption: string | null
  url: string
  created_at: string
}

export interface MoreModuleInfo {
  slug: string
  title: string
  description: string
  category: string
  backend_backed: boolean
}

export interface SubscriptionPlan {
  id: string
  code: string
  name: string
  description: string
  monthly_price: string
  max_employees: number
  csv_import_enabled: boolean
  nlp_search_enabled: boolean
  features: string[]
}

export interface UserSubscription {
  status: string
  started_at: string
  expires_at: string | null
  plan: SubscriptionPlan
  current_employee_count: number
  remaining_employee_seats: number
}

export interface SystemStats {
  total_users: number
  active_users: number
  admin_users: number
  hr_users: number
  total_employees: number
  total_departments: number
  total_roles: number
  total_skills: number
  total_audit_logs: number
  total_uploaded_files: number
  total_storage_bytes: number
  active_refresh_tokens: number
  last_audit_at: string | null
}
