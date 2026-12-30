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
import { Textarea } from '@/components/ui/textarea'
import { useAuth } from '@/contexts/auth-context'
import { ApiError, api } from '@/lib/api'
import { formatDate } from '@/lib/utils'
import type { Department } from '@/types/api'

type DepartmentRow = Department & Record<string, unknown>

export function DepartmentsPage() {
  const { canManage } = useAuth()
  const [departments, setDepartments] = React.useState<DepartmentRow[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Department | null>(null)
  const [deleting, setDeleting] = React.useState<Department | null>(null)

  const [name, setName] = React.useState('')
  const [code, setCode] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [formError, setFormError] = React.useState<string | null>(null)
  const [isSaving, setIsSaving] = React.useState(false)

  const loadDepartments = React.useCallback(async () => {
    setIsLoading(true)
    try {
      const data = await api.departments.list()
      setDepartments(data as DepartmentRow[])
    } finally {
      setIsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    void loadDepartments()
  }, [loadDepartments])

  const openCreate = () => {
    setEditing(null)
    setName('')
    setCode('')
    setDescription('')
    setFormError(null)
    setDialogOpen(true)
  }

  const openEdit = (dept: Department) => {
    setEditing(dept)
    setName(dept.name)
    setCode(dept.code)
    setDescription(dept.description ?? '')
    setFormError(null)
    setDialogOpen(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setIsSaving(true)
    try {
      if (editing) {
        await api.departments.update(editing.id, {
          name: name.trim(),
          code: code.trim(),
          description: description.trim() || null,
        })
      } else {
        await api.departments.create({
          name: name.trim(),
          code: code.trim(),
          description: description.trim() || undefined,
        })
      }
      setDialogOpen(false)
      await loadDepartments()
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : 'Unable to save department.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!deleting) return
    await api.departments.remove(deleting.id)
    setDeleting(null)
    await loadDepartments()
  }

  const columns = React.useMemo<EnterpriseColumnDef<DepartmentRow>[]>(
    () => [
      {
        id: 'code',
        accessorKey: 'code',
        header: 'Code',
        size: 100,
        cell: ({ row }) => (
          <Badge variant="outline" className="font-mono text-[11px]">
            {row.original.code}
          </Badge>
        ),
      },
      {
        id: 'name',
        accessorKey: 'name',
        header: 'Department Name',
        size: 200,
        cell: ({ row }) => <span className="font-medium">{row.original.name}</span>,
      },
      {
        id: 'description',
        accessorKey: 'description',
        header: 'Description',
        size: 360,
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
        id: 'is_active',
        accessorKey: 'is_active',
        header: 'Status',
        size: 100,
        cell: ({ row }) => (
          <Badge variant={row.original.is_active ? 'success' : 'secondary'}>
            {row.original.is_active ? 'Active' : 'Inactive'}
          </Badge>
        ),
      },
      {
        id: 'updated_at',
        accessorKey: 'updated_at',
        header: 'Updated',
        size: 120,
        cell: ({ row }) => (
          <span className="tabular-nums text-muted-foreground">
            {formatDate(row.original.updated_at)}
          </span>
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
                aria-label={`Edit ${row.original.name}`}
              >
                <Pencil className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-7 text-destructive hover:text-destructive"
                onClick={() => setDeleting(row.original)}
                aria-label={`Delete ${row.original.name}`}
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
          <h2 className="text-xl font-semibold tracking-tight">Departments</h2>
          <p className="text-xs text-muted-foreground">
            Manage organizational units and track assigned employee headcount.
          </p>
        </div>
        {canManage && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="size-3.5" />
            Add Department
          </Button>
        )}
      </div>

      <DataTable
        storageKey="magnus:departments-grid:v1"
        data={departments}
        columns={columns}
        defaultPinning={{ start: ['code'], end: ['actions'] }}
        isLoading={isLoading}
        getRowId={(row) => row.id}
        emptyMessage="No departments created yet."
      />

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit Department' : 'Create Department'}</DialogTitle>
            <DialogDescription>
              Department codes are normalized to uppercase automatically.
            </DialogDescription>
          </DialogHeader>
          {formError && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-[1fr_110px]">
              <div className="space-y-1.5">
                <Label htmlFor="dept-name">Department name *</Label>
                <Input
                  id="dept-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Engineering"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dept-code">Code *</Label>
                <Input
                  id="dept-code"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="ENG"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="dept-desc">Description</Label>
              <Textarea
                id="dept-desc"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Responsibilities and focus area..."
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
            <AlertDialogTitle>Delete {deleting?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Assigned employees will remain intact with their department set to unassigned.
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
