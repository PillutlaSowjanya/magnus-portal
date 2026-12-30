import * as React from 'react'
import { AlertCircle, Loader2, Pencil, Plus, Trash2 } from 'lucide-react'
import { DataTable, type EnterpriseColumnDef } from '@/components/data-table/data-table'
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/contexts/auth-context'
import { ApiError, api } from '@/lib/api'
import type { Department, JobRole } from '@/types/api'

type RoleRow = JobRole & Record<string, unknown>

export function RolesPage() {
  const { canManage } = useAuth()
  const [roles, setRoles] = React.useState<RoleRow[]>([])
  const [departments, setDepartments] = React.useState<Department[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<JobRole | null>(null)
  const [deleting, setDeleting] = React.useState<JobRole | null>(null)

  const [title, setTitle] = React.useState('')
  const [code, setCode] = React.useState('')
  const [level, setLevel] = React.useState('Mid')
  const [departmentId, setDepartmentId] = React.useState('none')
  const [description, setDescription] = React.useState('')
  const [formError, setFormError] = React.useState<string | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const loadData = React.useCallback(async () => {
    setIsLoading(true)
    try {
      const [rls, depts] = await Promise.all([api.roles.list(), api.departments.list()])
      setRoles(rls as RoleRow[])
      setDepartments(depts)
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void loadData()
  }, [loadData])

  const openCreate = () => {
    setEditing(null)
    setTitle('')
    setCode('')
    setLevel('Mid')
    setDepartmentId('none')
    setDescription('')
    setFormError(null)
    setDialogOpen(true)
  }

  const openEdit = (role: JobRole) => {
    setEditing(role)
    setTitle(role.title)
    setCode(role.code)
    setLevel(role.level)
    setDepartmentId(role.department_id ?? 'none')
    setDescription(role.description ?? '')
    setFormError(null)
    setDialogOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setIsSaving(true)
    try {
      const payload = {
        title: title.trim(),
        code: code.trim(),
        level: level.trim(),
        department_id: departmentId === 'none' ? null : departmentId,
        description: description.trim() || undefined,
      }
      if (editing) {
        await api.roles.update(editing.id, {
          ...payload,
          description: description.trim() || null,
        })
      } else {
        await api.roles.create(payload)
      }
      setDialogOpen(false)
      await loadData()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Unable to save job role.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    await api.roles.remove(deleting.id)
    setDeleting(null)
    await loadData()
  }

  const columns = React.useMemo<EnterpriseColumnDef<RoleRow>[]>(
    () => [
      {
        id: 'code',
        accessorKey: 'code',
        header: 'Code',
        size: 112,
        cell: ({ row }) => (
          <Badge variant="outline" className="font-mono text-[11px]">
            {row.original.code}
          </Badge>
        ),
      },
      {
        id: 'title',
        accessorKey: 'title',
        header: 'Role Title',
        size: 220,
        cell: ({ row }) => <span className="font-medium">{row.original.title}</span>,
      },
      {
        id: 'level',
        accessorKey: 'level',
        header: 'Level',
        size: 100,
        cell: ({ row }) => <Badge variant="secondary">{row.original.level}</Badge>,
      },
      {
        id: 'department_name',
        accessorKey: 'department_name',
        header: 'Department',
        size: 160,
        cell: ({ row }) =>
          row.original.department_name ?? <span className="text-muted-foreground">—</span>,
      },
      {
        id: 'description',
        accessorKey: 'description',
        header: 'Description',
        size: 320,
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.description || '—'}</span>
        ),
      },
      {
        id: 'employee_count',
        accessorKey: 'employee_count',
        header: 'Employees',
        size: 110,
        cell: ({ row }) => (
          <span className="tabular-nums font-medium">{row.original.employee_count}</span>
        ),
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        enablePinning: true,
        size: 92,
        cell: ({ row }) =>
          canManage ? (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="size-7"
                onClick={() => openEdit(row.original)}
                aria-label={`Edit ${row.original.title}`}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-destructive hover:text-destructive"
                onClick={() => setDeleting(row.original)}
                aria-label={`Delete ${row.original.title}`}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          ) : (
            <span className="text-muted-foreground text-[11px]">View only</span>
          ),
      },
    ],
    [canManage],
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Job Roles</h2>
          <p className="text-xs text-muted-foreground">
            Standardize titles, seniority levels, and department mappings across the company.
          </p>
        </div>
        {canManage && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-3.5" />
            Add Role
          </Button>
        )}
      </div>

      <DataTable
        storageKey="magnus:roles-grid:v1"
        data={roles}
        columns={columns}
        defaultPinning={{ start: ['code'], end: ['actions'] }}
        isLoading={isLoading}
        getRowId={(row) => row.id}
        emptyMessage="No job roles defined yet."
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Job Role' : 'Create Job Role'}</DialogTitle>
            <DialogDescription>Role codes are normalized to uppercase.</DialogDescription>
          </DialogHeader>
          {formError && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
              <div className="space-y-1.5">
                <Label htmlFor="role-title">Title *</Label>
                <Input
                  id="role-title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Senior Software Engineer"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="role-code">Code *</Label>
                <Input
                  id="role-code"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="ENG-SR"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Level</Label>
                <Select value={level} onValueChange={setLevel}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {['Intern', 'Junior', 'Mid', 'Senior', 'Lead', 'Manager', 'Director'].map(
                      (lvl) => (
                        <SelectItem key={lvl} value={lvl}>
                          {lvl}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select value={departmentId} onValueChange={setDepartmentId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Unassigned</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept.id} value={dept.id}>
                        {dept.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="role-desc">Description</Label>
              <Textarea
                id="role-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Scope and expectations..."
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSaving}>
                {isSaving && <Loader2 className="size-4 animate-spin" />}
                {editing ? 'Save changes' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleting?.title}?</AlertDialogTitle>
            <AlertDialogDescription>
              Assigned employees will remain intact with their role set to unassigned.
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
