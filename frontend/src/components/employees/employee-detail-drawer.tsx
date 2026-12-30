import { Link } from 'react-router'
import {
  Briefcase,
  Building2,
  Calendar,
  ExternalLink,
  Mail,
  MapPin,
  Pencil,
  Phone,
  X,
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatCurrency, formatDate, titleCaseEnum } from '@/lib/utils'
import type { Employee } from '@/types/api'

interface EmployeeDetailDrawerProps {
  employee: Employee | null
  onClose: () => void
  onEdit: (emp: Employee) => void
  canManage: boolean
}

export function EmployeeDetailDrawer({
  employee,
  onClose,
  onEdit,
  canManage,
}: EmployeeDetailDrawerProps) {
  if (!employee) return null
  const initials = `${employee.first_name[0] ?? ''}${employee.last_name[0] ?? ''}`.toUpperCase()

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-[1px]" onClick={onClose} />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-2xl animate-in slide-in-from-right duration-200">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-sm font-semibold text-primary">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground">{employee.full_name}</p>
              <p className="font-mono text-[11px] text-muted-foreground">
                {employee.employee_code}
              </p>
            </div>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close drawer">
            <X className="size-4" />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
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
            <Badge variant="outline">{titleCaseEnum(employee.employment_type)}</Badge>
            <span className="ml-auto text-sm font-semibold tabular-nums">
              {formatCurrency(employee.salary)}/yr
            </span>
          </div>

          <div className="space-y-2.5">
            {[
              { icon: Mail, label: 'Email', value: employee.email },
              { icon: Phone, label: 'Mobile', value: employee.mobile },
              { icon: Building2, label: 'Department', value: employee.department_name ?? '—' },
              { icon: Briefcase, label: 'Role', value: employee.role_title ?? '—' },
              { icon: MapPin, label: 'Location', value: `${employee.city}, ${employee.country}` },
              { icon: Calendar, label: 'Hire Date', value: formatDate(employee.hire_date) },
            ].map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-md border border-border px-3 py-2"
              >
                <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="w-20 shrink-0 text-[11px] text-muted-foreground">{label}</span>
                <span className="truncate font-medium text-foreground">{value}</span>
              </div>
            ))}
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
              Skills
            </p>
            {employee.skills.length === 0 ? (
              <p className="text-muted-foreground">No skills listed.</p>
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

          {employee.notes && (
            <div>
              <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                Notes
              </p>
              <p className="rounded-md bg-muted/50 p-3 leading-relaxed text-foreground">
                {employee.notes}
              </p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border px-5 py-3.5">
          <Button asChild variant="outline" size="sm">
            <Link to={`/employees/${employee.id}`} onClick={onClose}>
              <ExternalLink className="size-3.5" />
              Full Profile
            </Link>
          </Button>
          {canManage && (
            <Button
              size="sm"
              onClick={() => {
                onClose()
                onEdit(employee)
              }}
            >
              <Pencil className="size-3.5" />
              Edit Employee
            </Button>
          )}
        </div>
      </aside>
    </div>
  )
}
