import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import {
  Activity,
  ArrowUpRight,
  Building2,
  DollarSign,
  Sparkles,
  UserPlus,
  Users,
} from 'lucide-react'
import { api } from '@/lib/api'
import { formatCurrency, formatDate, titleCaseEnum } from '@/lib/utils'
import type { EmploymentStatus } from '@/types/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

function statusVariant(status: EmploymentStatus) {
  switch (status) {
    case 'active':
      return 'success' as const
    case 'onboarding':
      return 'info' as const
    case 'on_leave':
      return 'warning' as const
    default:
      return 'destructive' as const
  }
}

export function DashboardPage() {
  const { data: summary, isLoading, error } = useQuery({
    queryKey: ['analytics', 'summary'],
    queryFn: api.analytics.summary,
  })

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-lg" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Skeleton className="h-72 rounded-lg lg:col-span-2" />
          <Skeleton className="h-72 rounded-lg" />
        </div>
      </div>
    )
  }

  if (error || !summary) {
    return (
      <Card>
        <CardContent className="py-10 text-center text-sm text-destructive">
          {error instanceof Error ? error.message : 'Unable to load dashboard analytics.'}
        </CardContent>
      </Card>
    )
  }

  const maxDeptCount = Math.max(1, ...summary.department_headcount.map((d) => d.count))
  const maxSkillCount = Math.max(1, ...summary.top_skills.map((s) => s.count))

  const kpis = [
    {
      label: 'Total Employees',
      value: String(summary.total_employees),
      hint: `${summary.active_employees} active · ${summary.on_leave_employees} on leave`,
      icon: Users,
      tone: 'text-primary bg-primary/10',
    },
    {
      label: 'Onboarding Pipeline',
      value: String(summary.onboarding_employees),
      hint: `${summary.inactive_employees} inactive records`,
      icon: UserPlus,
      tone: 'text-sky-600 bg-sky-500/10 dark:text-sky-400',
    },
    {
      label: 'Org & Skill Catalog',
      value: `${summary.total_departments} / ${summary.total_skills}`,
      hint: `${summary.total_roles} job roles defined`,
      icon: Building2,
      tone: 'text-emerald-600 bg-emerald-500/10 dark:text-emerald-400',
    },
    {
      label: 'Average Compensation',
      value: formatCurrency(summary.average_salary),
      hint: 'Across all employee records',
      icon: DollarSign,
      tone: 'text-amber-600 bg-amber-500/10 dark:text-amber-400',
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Workforce Intelligence</h2>
          <p className="text-xs text-muted-foreground">
            Live headcount, skill distribution, status breakdown, and immutable audit activity.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link to="/more/autocomplete">
              <Sparkles className="size-3.5" />
              More Menu
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link to="/employees">
              Directory
              <ArrowUpRight className="size-3.5" />
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ label, value, hint, icon: Icon, tone }) => (
          <Card key={label}>
            <CardContent className="flex items-start justify-between p-5">
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">{label}</p>
                <p className="text-2xl font-semibold tracking-tight tabular-nums">{value}</p>
                <p className="text-[11px] text-muted-foreground">{hint}</p>
              </div>
              <div className={`flex size-9 items-center justify-center rounded-lg ${tone}`}>
                <Icon className="size-4" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Dept + Skills charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Headcount by Department</CardTitle>
            <CardDescription>Employee distribution across departments</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {summary.department_headcount.map((dept) => (
              <div key={dept.department_name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium">{dept.department_name}</span>
                  <span className="tabular-nums text-muted-foreground">{dept.count}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${Math.max(4, Math.round((dept.count / maxDeptCount) * 100))}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top Skill Distribution</CardTitle>
            <CardDescription>Most common skills from normalized M2M catalog</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {summary.top_skills.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">No skills recorded.</p>
            ) : (
              summary.top_skills.slice(0, 7).map((item) => (
                <div key={item.skill} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{item.skill}</span>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                        {item.category}
                      </Badge>
                    </div>
                    <span className="tabular-nums text-muted-foreground">{item.count}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all duration-500"
                      style={{ width: `${Math.max(5, Math.round((item.count / maxSkillCount) * 100))}%` }}
                    />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Status + Recent Audit Feed */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Employment Status</CardTitle>
            <CardDescription>Roster breakdown by lifecycle state</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {summary.status_breakdown.map((item) => {
              const share =
                summary.total_employees > 0
                  ? Math.round((item.count / summary.total_employees) * 100)
                  : 0
              return (
                <div
                  key={item.status}
                  className="flex items-center justify-between rounded-md border border-border px-3 py-2"
                >
                  <Badge variant={statusVariant(item.status)}>{titleCaseEnum(item.status)}</Badge>
                  <div className="text-right tabular-nums">
                    <span className="text-sm font-semibold">{item.count}</span>
                    <span className="ml-1.5 text-[11px] text-muted-foreground">({share}%)</span>
                  </div>
                </div>
              )
            })}
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Activity className="size-4 text-primary" />
                Recent Audit Feed
              </CardTitle>
              <CardDescription>Latest security and employee data events</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-border p-0">
            {summary.recent_activity.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No audit events logged yet.
              </p>
            ) : (
              summary.recent_activity.map((event) => (
                <div
                  key={event.id}
                  className="flex items-center justify-between gap-3 px-5 py-2.5 text-xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {event.action}
                      </Badge>
                      <span className="truncate text-muted-foreground">{event.actor_email}</span>
                    </div>
                  </div>
                  <span className="shrink-0 tabular-nums text-[11px] text-muted-foreground">
                    {formatDate(event.created_at)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
