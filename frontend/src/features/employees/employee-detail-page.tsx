import * as React from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  DollarSign,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Trash2,
} from 'lucide-react'
import { EmployeeFormDialog } from '@/components/employees/employee-form-dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/contexts/auth-context'
import { api } from '@/lib/api'
import { formatCurrency, formatDate, titleCaseEnum } from '@/lib/utils'
import type { Department, Employee, EmployeePayload, JobRole } from '@/types/api'

export function EmployeeDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { canManage } = useAuth()
  const [employee, setEmployee] = React.useState<Employee | null>(null)
  const [departments, setDepartments] = React.useState<Department[]>([])
  const [roles, setRoles] = React.useState<JobRole[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [editOpen, setEditOpen] = React.useState(false)
  const [deleteOpen, setDeleteOpen] = React.useState(false)

  const loadData = React.useCallback(async () => {
    if (!id) return
    setIsLoading(true)
    setError(null)
    try {
      const [emp, depts, rls] = await Promise.all([
        api.employees.get(id),
        api.departments.list(),
        api.roles.list(),
      ])
      setEmployee(emp)
      setDepartments(depts)
      setRoles(rls)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Employee not found.')
    } finally {
      setIsLoading(false)
    }
  }, [id])

  React.useEffect(() => {
    void loadData()
  }, [loadData])

  const handleUpdate = async (payload: EmployeePayload) => {
    if (!id) return
    const updated = await api.employees.update(id, payload)
    setEmployee(updated)
  }

  const handleDelete = async () => {
    if (!id) return
    await api.employees.remove(id)
    navigate('/employees')
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-44 rounded-lg" />
        <Skeleton className="h-56 rounded-lg" />
      </div>
    )
  }

  if (error || !employee) {
    return (
      <div className="space-y-4">
        <Button asChild variant="outline" size="sm">
          <Link to="/employees">
            <ArrowLeft className="size-3.5" />
            Back to employees
          </Link>
        </Button>
        <Card>
          <CardContent className="py-10 text-center text-sm text-destructive">
            {error ?? 'Employee not found.'}
          </CardContent>
        </Card>
      </div>
    )
  }

  const initials = `${employee.first_name[0] ?? ''}${employee.last_name[0] ?? ''}`.toUpperCase()

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="outline" size="sm">
          <Link to="/employees">
            <ArrowLeft className="size-3.5" />
            Back to employees
          </Link>
        </Button>
        {canManage && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="size-3.5" />
              Edit Profile
            </Button>
            <Button variant="destructive" size="sm" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="size-3.5" />
              Delete
            </Button>
          </div>
        )}
      </div>

      {/* Hero summary */}
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-6">
          <div className="flex items-center gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-primary/12 text-lg font-semibold text-primary">
              {initials}
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold tracking-tight">{employee.full_name}</h2>
                <Badge variant="outline" className="font-mono text-[11px]">
                  {employee.employee_code}
                </Badge>
                <Badge
                  variant={
                    employee.status === 'active'
                      ? 'success'
                      : employee.status === 'onboarding'
                        ? 'info'
                        : employee.status === 'on_leave'
                          ? 'warning'
                          : 'destructive'
                  }
                >
                  {titleCaseEnum(employee.status)}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">
                {employee.role_title ?? 'Unassigned Role'} ·{' '}
                {employee.department_name ?? 'Unassigned Department'} ·{' '}
                {titleCaseEnum(employee.employment_type)}
              </p>
            </div>
          </div>

          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
              Annual Compensation
            </p>
            <p className="text-xl font-semibold tabular-nums">{formatCurrency(employee.salary)}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Employee Information</CardTitle>
            <CardDescription>Contact details, placement, and location</CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 text-xs">
            {[
              { icon: Mail, label: 'Work Email', value: employee.email },
              { icon: Phone, label: 'Mobile', value: employee.mobile },
              { icon: Building2, label: 'Department', value: employee.department_name ?? '—' },
              { icon: Briefcase, label: 'Job Role', value: employee.role_title ?? '—' },
              { icon: Calendar, label: 'Hire Date', value: formatDate(employee.hire_date) },
              { icon: DollarSign, label: 'Compensation', value: formatCurrency(employee.salary) },
              { icon: MapPin, label: 'Location', value: `${employee.city}, ${employee.country}` },
              { icon: Calendar, label: 'Gender', value: titleCaseEnum(employee.gender) },
            ].map(({ icon: Icon, label, value }) => (
              <div key={label} className="flex items-start gap-2.5 rounded-md border border-border p-3">
                <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                    {label}
                  </p>
                  <p className="mt-0.5 font-medium text-foreground">{value}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Skills & Notes</CardTitle>
            <CardDescription>Capabilities and internal HR notes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs">
            <div>
              <p className="mb-2 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Skills
              </p>
              {employee.skills.length === 0 ? (
                <p className="text-muted-foreground">No skills recorded.</p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {employee.skills.map((skill) => (
                    <Badge key={skill} variant="default">
                      {skill}
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Address
              </p>
              <p className="text-foreground">{employee.address || '—'}</p>
            </div>

            <div>
              <p className="mb-1 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                Notes
              </p>
              <p className="text-foreground leading-relaxed">{employee.notes || '—'}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <EmployeeFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        employee={employee}
        departments={departments}
        roles={roles}
        onSubmit={handleUpdate}
      />

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {employee.full_name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes employee record {employee.employee_code}.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
