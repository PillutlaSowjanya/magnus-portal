import * as React from 'react'
import { Link } from 'react-router'
import type { SortingState } from '@tanstack/react-table'
import {
  Download,
  Eye,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { DataTable, type EnterpriseColumnDef } from '@/components/data-table/data-table'
import { EmployeeDetailDrawer } from '@/components/employees/employee-detail-drawer'
import { EmployeeFormDialog } from '@/components/employees/employee-form-dialog'
import { ImportDialog } from '@/components/employees/import-dialog'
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
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuth } from '@/contexts/auth-context'
import { api } from '@/lib/api'
import { formatCurrency, formatDate, titleCaseEnum } from '@/lib/utils'
import type { Department, Employee, EmployeePayload, EmploymentStatus, JobRole } from '@/types/api'

type EmployeeRowData = Employee & Record<string, unknown>

function statusBadgeVariant(status: EmploymentStatus) {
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

export function EmployeesPage() {
  const { canManage } = useAuth()
  const [rows, setRows] = React.useState<EmployeeRowData[]>([])
  const [total, setTotal] = React.useState(0)
  const [totalPages, setTotalPages] = React.useState(1)
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(20)
  const [sorting, setSorting] = React.useState<SortingState>([{ id: 'employee_code', desc: false }])
  const [searchInput, setSearchInput] = React.useState('')
  const [search, setSearch] = React.useState('')
  const [departmentFilter, setDepartmentFilter] = React.useState('all')
  const [statusFilter, setStatusFilter] = React.useState('all')
  const [typeFilter, setTypeFilter] = React.useState('all')
  const [cityFilter, setCityFilter] = React.useState('')
  const [skillFilter, setSkillFilter] = React.useState('')

  const [nlpInput, setNlpInput] = React.useState('')
  const [nlpChips, setNlpChips] = React.useState<string[]>([])

  const [departments, setDepartments] = React.useState<Department[]>([])
  const [roles, setRoles] = React.useState<JobRole[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)

  const [formOpen, setFormOpen] = React.useState(false)
  const [importOpen, setImportOpen] = React.useState(false)
  const [editingEmployee, setEditingEmployee] = React.useState<Employee | null>(null)
  const [drawerEmployee, setDrawerEmployee] = React.useState<Employee | null>(null)
  const [deletingEmployee, setDeletingEmployee] = React.useState<Employee | null>(null)

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim())
      setPage(1)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  React.useEffect(() => {
    Promise.all([api.departments.list(), api.roles.list()])
      .then(([depts, rls]) => {
        setDepartments(depts)
        setRoles(rls)
      })
      .catch(() => {})
  }, [])

  const loadEmployees = React.useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const sort = sorting[0]
      const result = await api.employees.list({
        search: search || undefined,
        department_id: departmentFilter === 'all' ? undefined : departmentFilter,
        status: statusFilter === 'all' ? undefined : statusFilter,
        employment_type: typeFilter === 'all' ? undefined : typeFilter,
        city: cityFilter || undefined,
        skill: skillFilter || undefined,
        sort_by: sort ? sort.id : 'created_at',
        sort_dir: sort ? (sort.desc ? 'desc' : 'asc') : 'desc',
        page,
        page_size: pageSize,
      })
      setRows(result.items as EmployeeRowData[])
      setTotal(result.total)
      setTotalPages(result.total_pages)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load employees')
    } finally {
      setIsLoading(false)
    }
  }, [search, departmentFilter, statusFilter, typeFilter, cityFilter, skillFilter, sorting, page, pageSize])

  React.useEffect(() => {
    void loadEmployees()
  }, [loadEmployees])

  const handleApplyNlp = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nlpInput.trim()) return
    try {
      const parsed = await api.employees.parseQuery(nlpInput.trim())
      setDepartmentFilter(parsed.department_id ?? 'all')
      setStatusFilter(parsed.status ?? 'all')
      setTypeFilter(parsed.employment_type ?? 'all')
      setCityFilter(parsed.city ?? '')
      setSkillFilter(parsed.skill ?? '')
      setSearchInput(parsed.search ?? '')
      setSearch(parsed.search ?? '')
      setNlpChips(parsed.explanation)
      setPage(1)
    } catch {
      setError('Could not parse smart filter query.')
    }
  }

  const handleSave = async (payload: EmployeePayload) => {
    if (editingEmployee) {
      await api.employees.update(editingEmployee.id, payload)
    } else {
      await api.employees.create(payload)
    }
    await loadEmployees()
  }

  const handleDelete = async () => {
    if (!deletingEmployee) return
    await api.employees.remove(deletingEmployee.id)
    setDeletingEmployee(null)
    await loadEmployees()
  }

  const hasFilters =
    Boolean(searchInput) ||
    Boolean(cityFilter) ||
    Boolean(skillFilter) ||
    departmentFilter !== 'all' ||
    statusFilter !== 'all' ||
    typeFilter !== 'all'

  const clearFilters = () => {
    setSearchInput('')
    setSearch('')
    setDepartmentFilter('all')
    setStatusFilter('all')
    setTypeFilter('all')
    setCityFilter('')
    setSkillFilter('')
    setNlpInput('')
    setNlpChips([])
    setPage(1)
  }

  const exportUrl = api.employees.exportUrl({
    search: search || undefined,
    department_id: departmentFilter === 'all' ? undefined : departmentFilter,
    status: statusFilter === 'all' ? undefined : statusFilter,
    employment_type: typeFilter === 'all' ? undefined : typeFilter,
    city: cityFilter || undefined,
    skill: skillFilter || undefined,
  })

  const columns = React.useMemo<EnterpriseColumnDef<EmployeeRowData>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={
              table.getIsAllPageRowsSelected()
                ? true
                : table.getIsSomePageRowsSelected()
                  ? 'indeterminate'
                  : false
            }
            onCheckedChange={(value) => table.toggleAllPageRowsSelected(Boolean(value))}
            aria-label="Select all rows"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
            aria-label={`Select ${row.original.full_name}`}
          />
        ),
        enableSorting: false,
        enableHiding: false,
        enablePinning: true,
        size: 42,
      },
      {
        id: 'employee_code',
        accessorKey: 'employee_code',
        header: 'Code',
        size: 112,
        enableHiding: false,
        cell: ({ row }) => (
          <span className="font-mono text-[11px] font-medium text-muted-foreground">
            {row.original.employee_code}
          </span>
        ),
      },
      {
        id: 'first_name',
        accessorKey: 'first_name',
        header: 'Employee',
        size: 200,
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => setDrawerEmployee(row.original)}
            className="font-medium text-foreground hover:text-primary hover:underline cursor-pointer text-left"
          >
            {row.original.full_name}
          </button>
        ),
      },
      {
        id: 'email',
        accessorKey: 'email',
        header: 'Email',
        size: 235,
        cell: ({ row }) => <span className="text-muted-foreground">{row.original.email}</span>,
      },
      {
        id: 'mobile',
        accessorKey: 'mobile',
        header: 'Mobile',
        size: 148,
        cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{row.original.mobile}</span>,
      },
      {
        id: 'department_name',
        accessorKey: 'department_name',
        header: 'Department',
        size: 160,
        cell: ({ row }) => row.original.department_name ?? <span className="text-muted-foreground">—</span>,
      },
      {
        id: 'role_title',
        accessorKey: 'role_title',
        header: 'Job Role',
        size: 195,
        cell: ({ row }) => row.original.role_title ?? <span className="text-muted-foreground">—</span>,
      },
      {
        id: 'status',
        accessorKey: 'status',
        header: 'Status',
        size: 120,
        cell: ({ row }) => (
          <Badge variant={statusBadgeVariant(row.original.status)}>
            {titleCaseEnum(row.original.status)}
          </Badge>
        ),
      },
      {
        id: 'employment_type',
        accessorKey: 'employment_type',
        header: 'Type',
        size: 118,
        cell: ({ row }) => (
          <span className="text-muted-foreground">{titleCaseEnum(row.original.employment_type)}</span>
        ),
      },
      { id: 'city', accessorKey: 'city', header: 'City', size: 128 },
      { id: 'country', accessorKey: 'country', header: 'Country', size: 132 },
      {
        id: 'hire_date',
        accessorKey: 'hire_date',
        header: 'Hire Date',
        size: 120,
        cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{formatDate(row.original.hire_date)}</span>,
      },
      {
        id: 'salary',
        accessorKey: 'salary',
        header: 'Salary',
        size: 118,
        cell: ({ row }) => <span className="tabular-nums font-medium">{formatCurrency(row.original.salary)}</span>,
      },
      {
        id: 'skills',
        accessorKey: 'skills',
        header: 'Skills',
        enableSorting: false,
        size: 220,
        cell: ({ row }) => {
          const skills = row.original.skills ?? []
          if (skills.length === 0) return <span className="text-muted-foreground">—</span>
          const shown = skills.slice(0, 2)
          const rest = skills.length - shown.length
          return (
            <div className="flex items-center gap-1">
              {shown.map((skill) => (
                <Badge key={skill} variant="secondary" className="text-[10px] px-1.5 py-0">
                  {skill}
                </Badge>
              ))}
              {rest > 0 && <span className="text-[10px] text-muted-foreground">+{rest}</span>}
            </div>
          )
        },
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        enablePinning: true,
        size: 76,
        cell: ({ row }) => (
          <div className="flex items-center justify-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-7" aria-label="Row actions">
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setDrawerEmployee(row.original)}>
                  <Eye className="size-3.5" />
                  Quick Drawer
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link to={`/employees/${row.original.id}`}>
                    <Eye className="size-3.5" />
                    Full Profile
                  </Link>
                </DropdownMenuItem>
                {canManage && (
                  <>
                    <DropdownMenuItem
                      onClick={() => {
                        setEditingEmployee(row.original)
                        setFormOpen(true)
                      }}
                    >
                      <Pencil className="size-3.5" />
                      Edit
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="text-destructive focus:text-destructive"
                      onClick={() => setDeletingEmployee(row.original)}
                    >
                      <Trash2 className="size-3.5" />
                      Delete
                    </DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ),
      },
    ],
    [canManage],
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Employees Directory</h2>
          <p className="text-xs text-muted-foreground">
            Click a name for the detail drawer, drag column headers to reorder (saved), or try natural-language search.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canManage && (
            <Button variant="outline" size="sm" onClick={() => setImportOpen(true)}>
              <Upload className="size-3.5" />
              Import CSV
            </Button>
          )}
          <Button asChild variant="outline" size="sm">
            <a href={exportUrl} download="employees.csv">
              <Download className="size-3.5" />
              Export CSV
            </a>
          </Button>
          {canManage && (
            <Button
              size="sm"
              onClick={() => {
                setEditingEmployee(null)
                setFormOpen(true)
              }}
            >
              <Plus className="size-3.5" />
              Add Employee
            </Button>
          )}
        </div>
      </div>

      {/* NLP Smart Filter Bar */}
      <form onSubmit={handleApplyNlp} className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-card p-2.5 shadow-xs">
        <div className="relative flex-1 min-w-[240px]">
          <Sparkles className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-primary" />
          <Input
            value={nlpInput}
            onChange={(e) => setNlpInput(e.target.value)}
            placeholder='Smart filter: e.g. "active engineers in Hyderabad with Python"'
            className="h-8 pl-8 text-xs border-dashed"
          />
        </div>
        <Button type="submit" size="sm" variant="secondary" className="h-8">
          Parse & Filter
        </Button>
        {nlpChips.length > 0 && (
          <div className="flex flex-wrap items-center gap-1 w-full pt-1">
            <span className="text-[10px] font-medium text-muted-foreground mr-1">Parsed:</span>
            {nlpChips.map((chip) => (
              <Badge key={chip} variant="default" className="text-[10px]">
                {chip}
              </Badge>
            ))}
          </div>
        )}
      </form>

      {error && (
        <div className="rounded-md border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive">
          {error}
        </div>
      )}

      <DataTable
        storageKey="magnus:employees-grid:v2"
        data={rows}
        columns={columns}
        defaultPinning={{ start: ['select', 'employee_code'], end: ['actions'] }}
        isLoading={isLoading}
        getRowId={(row) => row.id}
        manualSorting
        sorting={sorting}
        onSortingChange={(next) => {
          setSorting(next)
          setPage(1)
        }}
        page={page}
        pageSize={pageSize}
        total={total}
        totalPages={totalPages}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size)
          setPage(1)
        }}
        emptyMessage={
          hasFilters
            ? 'No employees match your current filters.'
            : 'No employees yet. Add your first employee or import a CSV.'
        }
        toolbarLeft={
          <>
            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search name, email, code..."
                className="h-8 pl-8 text-xs"
              />
            </div>
            <Select
              value={departmentFilter}
              onValueChange={(v) => {
                setDepartmentFilter(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="h-8 w-36 text-xs">
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All departments</SelectItem>
                {departments.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="h-8 w-32 text-xs">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="onboarding">Onboarding</SelectItem>
                <SelectItem value="on_leave">On Leave</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={typeFilter}
              onValueChange={(v) => {
                setTypeFilter(v)
                setPage(1)
              }}
            >
              <SelectTrigger className="h-8 w-28 text-xs">
                <SelectValue placeholder="Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All types</SelectItem>
                <SelectItem value="full_time">Full Time</SelectItem>
                <SelectItem value="part_time">Part Time</SelectItem>
                <SelectItem value="contract">Contract</SelectItem>
                <SelectItem value="intern">Intern</SelectItem>
              </SelectContent>
            </Select>
            {(cityFilter || skillFilter) && (
              <>
                {cityFilter && <Badge variant="info">City: {cityFilter}</Badge>}
                {skillFilter && <Badge variant="default">Skill: {skillFilter}</Badge>}
              </>
            )}
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters} className="h-8 text-xs">
                <X className="size-3.5" />
                Clear
              </Button>
            )}
          </>
        }
      />

      <EmployeeFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        employee={editingEmployee}
        departments={departments}
        roles={roles}
        onSubmit={handleSave}
      />

      <ImportDialog open={importOpen} onOpenChange={setImportOpen} onImported={loadEmployees} />

      <EmployeeDetailDrawer
        employee={drawerEmployee}
        onClose={() => setDrawerEmployee(null)}
        onEdit={(emp) => {
          setEditingEmployee(emp)
          setFormOpen(true)
        }}
        canManage={canManage}
      />

      <AlertDialog
        open={Boolean(deletingEmployee)}
        onOpenChange={(open) => {
          if (!open) setDeletingEmployee(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete employee record?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes{' '}
              <span className="font-medium text-foreground">{deletingEmployee?.full_name}</span> (
              {deletingEmployee?.employee_code}).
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
