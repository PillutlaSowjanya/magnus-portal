import { BrowserRouter, Navigate, Route, Routes } from 'react-router'
import { AppShell } from '@/components/layout/app-shell'
import { AuthProvider } from '@/contexts/auth-context'
import { AdminPage } from '@/features/admin/admin-page'
import { AdminLoginPage } from '@/features/auth/admin-login-page'
import { ForgotPasswordPage } from '@/features/auth/forgot-password-page'
import { LoginPage } from '@/features/auth/login-page'
import { RegisterPage } from '@/features/auth/register-page'
import { ResetPasswordPage } from '@/features/auth/reset-password-page'
import { DashboardPage } from '@/features/dashboard/dashboard-page'
import { EmployeesPage } from '@/features/employees/employees-page'
import { MoreHubPage } from '@/features/more/more-hub-page'
import { SubscriptionPage } from '@/features/subscription/subscription-page'
import { EmployeeDetailPage } from '@/features/employees/employee-detail-page'
import { DepartmentsPage } from '@/features/org/departments-page'
import { RolesPage } from '@/features/org/roles-page'
import { ProtectedRoute } from '@/routes/protected-route'
import { RoleRoute } from '@/routes/role-route'

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route index element={<DashboardPage />} />
              <Route path="/employees" element={<EmployeesPage />} />
              <Route path="/employees/:id" element={<EmployeeDetailPage />} />
              <Route path="/departments" element={<DepartmentsPage />} />
              <Route path="/roles" element={<RolesPage />} />
              <Route path="/more" element={<Navigate to="/more/tabs" replace />} />
              <Route path="/more/:module" element={<MoreHubPage />} />
              <Route path="/subscription" element={<SubscriptionPage />} />

              <Route element={<RoleRoute allowed={['admin']} />}>
                <Route path="/admin" element={<AdminPage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
