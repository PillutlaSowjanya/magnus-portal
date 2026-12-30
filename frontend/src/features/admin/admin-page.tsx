import * as React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Activity, Database, FileImage, KeyRound, Shield, Users } from 'lucide-react'
import { useAuth } from '@/contexts/auth-context'
import { api } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import type { UserRole } from '@/types/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

export function AdminPage() {
  const { user: currentUser } = useAuth()
  const qc = useQueryClient()
  const [tab, setTab] = React.useState<'users' | 'audit' | 'stats'>('users')
  const [userSearch, setUserSearch] = React.useState('')
  const [auditSearch, setAuditSearch] = React.useState('')
  const [auditPage, setAuditPage] = React.useState(1)

  const statsQuery = useQuery({ queryKey: ['admin', 'stats'], queryFn: api.admin.stats })
  const usersQuery = useQuery({
    queryKey: ['admin', 'users', userSearch],
    queryFn: () => api.admin.users(userSearch || undefined),
  })
  const auditQuery = useQuery({
    queryKey: ['admin', 'audit', auditSearch, auditPage],
    queryFn: () =>
      api.admin.auditLogs({ search: auditSearch || undefined, page: auditPage, page_size: 20 }),
  })

  const updateUser = useMutation({
    mutationFn: ({ id, role, is_active }: { id: string; role?: UserRole; is_active?: boolean }) =>
      api.admin.updateUser(id, { role, is_active }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['admin'] })
    },
  })

  const stats = statsQuery.data

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight flex items-center gap-2">
            <Shield className="size-5 text-primary" />
            Admin Console
          </h2>
          <p className="text-xs text-muted-foreground">
            Manage portal users, inspect immutable audit logs, and monitor platform metrics.
          </p>
        </div>
        <div className="flex items-center gap-1 rounded-lg border border-border bg-card p-1">
          {[
            { id: 'users', label: 'Users' },
            { id: 'audit', label: 'Audit Logs' },
            { id: 'stats', label: 'System Stats' },
          ].map((item) => (
            <Button
              key={item.id}
              size="sm"
              variant={tab === item.id ? 'default' : 'ghost'}
              className="h-7 text-xs"
              onClick={() => setTab(item.id as 'users' | 'audit' | 'stats')}
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      {tab === 'users' && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Portal Accounts</CardTitle>
              <CardDescription>Assign RBAC roles or deactivate sessions</CardDescription>
            </div>
            <Input
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Filter users..."
              className="h-8 w-56 text-xs"
            />
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-y border-border bg-surface-header text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-2.5 whitespace-nowrap">Name</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Email</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Role</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Status</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Last Login</th>
                  <th className="px-5 py-2.5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(usersQuery.data ?? []).map((u) => {
                  const isSelf = u.id === currentUser?.id
                  return (
                    <tr key={u.id} className="hover:bg-muted/40">
                      <td className="px-5 py-2.5 font-medium whitespace-nowrap">{u.full_name}</td>
                      <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">{u.email}</td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <select
                          aria-label={`Role for ${u.email}`}
                          value={u.role}
                          disabled={updateUser.isPending}
                          onChange={(e) =>
                            updateUser.mutate({ id: u.id, role: e.target.value as UserRole })
                          }
                          className="h-7 rounded border border-input bg-card px-2 text-xs text-foreground"
                        >
                          <option value="employee">employee</option>
                          <option value="hr">hr</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <Badge variant={u.is_active ? 'success' : 'destructive'}>
                          {u.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground tabular-nums whitespace-nowrap">
                        {formatDate(u.last_login_at)}
                      </td>
                      <td className="px-5 py-2.5 text-right whitespace-nowrap">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs"
                          disabled={isSelf || updateUser.isPending}
                          onClick={() => updateUser.mutate({ id: u.id, is_active: !u.is_active })}
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === 'audit' && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Audit Log Explorer</CardTitle>
              <CardDescription>Immutable log of authentication, CRUD, import, and admin actions</CardDescription>
            </div>
            <Input
              value={auditSearch}
              onChange={(e) => {
                setAuditSearch(e.target.value)
                setAuditPage(1)
              }}
              placeholder="Search actor or action..."
              className="h-8 w-56 text-xs"
            />
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-y border-border bg-surface-header text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  <th className="px-5 py-2.5 whitespace-nowrap">Action</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Actor</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Entity</th>
                  <th className="px-4 py-2.5 whitespace-nowrap">Details</th>
                  <th className="px-5 py-2.5 text-right whitespace-nowrap">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(auditQuery.data?.items ?? []).map((log) => (
                  <tr key={log.id} className="hover:bg-muted/40">
                    <td className="px-5 py-2.5 whitespace-nowrap">
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {log.action}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">
                      {log.actor_email}
                    </td>
                    <td className="px-4 py-2.5 whitespace-nowrap">{log.entity_type}</td>
                    <td className="px-4 py-2.5 font-mono text-[10px] text-muted-foreground max-w-xs truncate">
                      {JSON.stringify(log.details)}
                    </td>
                    <td className="px-5 py-2.5 text-right tabular-nums text-muted-foreground whitespace-nowrap">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between border-t border-border px-5 py-2.5 text-xs text-muted-foreground">
              <span>
                Page {auditQuery.data?.page ?? 1} of {auditQuery.data?.total_pages ?? 1} (
                {auditQuery.data?.total ?? 0} logs)
              </span>
              <div className="flex gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7"
                  disabled={auditPage <= 1}
                  onClick={() => setAuditPage((p) => p - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7"
                  disabled={auditPage >= (auditQuery.data?.total_pages ?? 1)}
                  onClick={() => setAuditPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'stats' && stats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: Users, label: 'Portal Users', value: `${stats.active_users} / ${stats.total_users}`, sub: `${stats.admin_users} admin · ${stats.hr_users} HR` },
            { icon: Database, label: 'Directory Records', value: `${stats.total_employees}`, sub: `${stats.total_departments} depts · ${stats.total_roles} roles · ${stats.total_skills} skills` },
            { icon: KeyRound, label: 'Active Refresh Sessions', value: `${stats.active_refresh_tokens}`, sub: 'Rotating HttpOnly cookies' },
            { icon: Activity, label: 'Audit Entries', value: `${stats.total_audit_logs}`, sub: stats.last_audit_at ? `Last: ${formatDate(stats.last_audit_at)}` : 'None yet' },
            { icon: FileImage, label: 'Uploaded Files', value: `${stats.total_uploaded_files}`, sub: `${(stats.total_storage_bytes / 1024).toFixed(1)} KB stored` },
          ].map(({ icon: Icon, label, value, sub }) => (
            <Card key={label}>
              <CardContent className="flex items-start justify-between p-5">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-muted-foreground">{label}</p>
                  <p className="text-2xl font-semibold tabular-nums">{value}</p>
                  <p className="text-[11px] text-muted-foreground">{sub}</p>
                </div>
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
