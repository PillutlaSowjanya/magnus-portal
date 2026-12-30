import * as React from 'react'
import {
  flexRender,
  stockFeatures,
  useTable,
  type Column,
  type ColumnDef,
  type ColumnOrderState,
  type ColumnPinningState,
  type RowSelectionState,
  type SortingState,
  type StockFeatures,
  type ColumnVisibilityState,
} from '@tanstack/react-table'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  GripVertical,
  Pin,
  RotateCcw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

export type EnterpriseColumnDef<TData extends Record<string, unknown>> = ColumnDef<
  StockFeatures,
  TData,
  unknown
>

interface DataTableProps<TData extends Record<string, unknown>> {
  storageKey: string
  data: TData[]
  columns: EnterpriseColumnDef<TData>[]
  defaultPinning?: ColumnPinningState
  isLoading?: boolean
  emptyMessage?: string
  toolbarLeft?: React.ReactNode
  toolbarRight?: React.ReactNode
  maxHeightClassName?: string
  getRowId?: (row: TData, index: number) => string
  // Optional server-side sorting
  manualSorting?: boolean
  sorting?: SortingState
  onSortingChange?: (sorting: SortingState) => void
  // Optional server-side pagination
  page?: number
  pageSize?: number
  total?: number
  totalPages?: number
  onPageChange?: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
}

function readStoredOrder(storageKey: string, validIds: string[]): ColumnOrderState {
  try {
    const raw = window.localStorage.getItem(`${storageKey}:columnOrder`)
    if (!raw) return validIds
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return validIds
    const filtered = parsed.filter(
      (id): id is string => typeof id === 'string' && validIds.includes(id),
    )
    const missing = validIds.filter((id) => !filtered.includes(id))
    return [...filtered, ...missing]
  } catch {
    return validIds
  }
}

function readStoredVisibility(storageKey: string): ColumnVisibilityState {
  try {
    const raw = window.localStorage.getItem(`${storageKey}:columnVisibility`)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as ColumnVisibilityState) : {}
  } catch {
    return {}
  }
}

function readStoredPinning(
  storageKey: string,
  fallback: ColumnPinningState,
  validIds: string[],
): ColumnPinningState {
  try {
    const raw = window.localStorage.getItem(`${storageKey}:columnPinning`)
    if (!raw) return fallback
    const parsed = JSON.parse(raw) as Partial<ColumnPinningState>
    const start = Array.isArray(parsed.start)
      ? parsed.start.filter((id): id is string => validIds.includes(id))
      : fallback.start
    const end = Array.isArray(parsed.end)
      ? parsed.end.filter((id): id is string => validIds.includes(id) && !start.includes(id))
      : fallback.end
    return { start, end }
  } catch {
    return fallback
  }
}

function getColumnPinningStyle<TData extends Record<string, unknown>>(
  column: Column<StockFeatures, TData, unknown>,
  isHeader: boolean,
): React.CSSProperties {
  const isPinned = column.getIsPinned()
  const width = column.getSize()
  const base: React.CSSProperties = {
    width,
    minWidth: width,
    maxWidth: column.columnDef.maxSize,
  }
  if (!isPinned) {
    return base
  }
  return {
    ...base,
    position: 'sticky',
    insetInlineStart: isPinned === 'start' ? `${column.getStart('start')}px` : undefined,
    insetInlineEnd: isPinned === 'end' ? `${column.getAfter('end')}px` : undefined,
    zIndex: isHeader ? 30 : 10,
  }
}

export function DataTable<TData extends Record<string, unknown>>({
  storageKey,
  data,
  columns,
  defaultPinning = { start: [], end: [] },
  isLoading = false,
  emptyMessage = 'No records found.',
  toolbarLeft,
  toolbarRight,
  maxHeightClassName = 'max-h-[calc(100vh-19rem)]',
  getRowId,
  manualSorting = false,
  sorting: controlledSorting,
  onSortingChange,
  page = 1,
  pageSize = 20,
  total,
  totalPages,
  onPageChange,
  onPageSizeChange,
}: DataTableProps<TData>) {
  const allColumnIds = React.useMemo(
    () =>
      columns
        .map((col) => {
          if ('id' in col && col.id) return col.id
          if ('accessorKey' in col && typeof col.accessorKey === 'string') return col.accessorKey
          return ''
        })
        .filter(Boolean),
    [columns],
  )

  const [columnOrder, setColumnOrder] = React.useState<ColumnOrderState>(() =>
    readStoredOrder(storageKey, allColumnIds),
  )
  const [columnVisibility, setColumnVisibility] = React.useState<ColumnVisibilityState>(() =>
    readStoredVisibility(storageKey),
  )
  const [columnPinning, setColumnPinning] = React.useState<ColumnPinningState>(() =>
    readStoredPinning(storageKey, defaultPinning, allColumnIds),
  )
  const [internalSorting, setInternalSorting] = React.useState<SortingState>([])
  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})
  const [draggedColumnId, setDraggedColumnId] = React.useState<string | null>(null)
  const [dragOverColumnId, setDragOverColumnId] = React.useState<string | null>(null)

  const activeSorting = controlledSorting ?? internalSorting

  React.useEffect(() => {
    try {
      window.localStorage.setItem(`${storageKey}:columnOrder`, JSON.stringify(columnOrder))
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, columnOrder])

  React.useEffect(() => {
    try {
      window.localStorage.setItem(
        `${storageKey}:columnVisibility`,
        JSON.stringify(columnVisibility),
      )
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, columnVisibility])

  React.useEffect(() => {
    try {
      window.localStorage.setItem(`${storageKey}:columnPinning`, JSON.stringify(columnPinning))
    } catch {
      // Ignore storage quota errors
    }
  }, [storageKey, columnPinning])

  const table = useTable({
    features: stockFeatures,
    columns,
    data,
    getRowId,
    manualSorting,
    enableColumnPinning: true,
    enableColumnResizing: false,
    enableRowSelection: true,
    state: {
      columnOrder,
      columnVisibility,
      columnPinning,
      sorting: activeSorting,
      rowSelection,
    },
    onColumnOrderChange: setColumnOrder,
    onColumnVisibilityChange: setColumnVisibility,
    onColumnPinningChange: setColumnPinning,
    onRowSelectionChange: setRowSelection,
    onSortingChange: (updater) => {
      const next = typeof updater === 'function' ? updater(activeSorting) : updater
      if (onSortingChange) {
        onSortingChange(next)
      } else {
        setInternalSorting(next)
      }
    },
  })

  const handleResetLayout = () => {
    setColumnOrder(allColumnIds)
    setColumnVisibility({})
    setColumnPinning(defaultPinning)
    try {
      window.localStorage.removeItem(`${storageKey}:columnOrder`)
      window.localStorage.removeItem(`${storageKey}:columnVisibility`)
      window.localStorage.removeItem(`${storageKey}:columnPinning`)
    } catch {
      // Ignore
    }
  }

  const handleDropColumn = (targetId: string) => {
    if (!draggedColumnId || draggedColumnId === targetId) {
      setDraggedColumnId(null)
      setDragOverColumnId(null)
      return
    }
    const current = columnOrder.length ? [...columnOrder] : [...allColumnIds]
    const fromIdx = current.indexOf(draggedColumnId)
    const toIdx = current.indexOf(targetId)
    if (fromIdx === -1 || toIdx === -1) {
      setDraggedColumnId(null)
      setDragOverColumnId(null)
      return
    }
    const [moved] = current.splice(fromIdx, 1)
    current.splice(toIdx, 0, moved)
    setColumnOrder(current)
    setDraggedColumnId(null)
    setDragOverColumnId(null)
  }

  const startPinnedCols = table.getStartVisibleLeafColumns()
  const endPinnedCols = table.getEndVisibleLeafColumns()
  const lastStartId = startPinnedCols[startPinnedCols.length - 1]?.id
  const firstEndId = endPinnedCols[0]?.id

  const selectedCount = Object.keys(rowSelection).filter((k) => rowSelection[k]).length
  const visibleRows = table.getRowModel().rows
  const effectiveTotal = total ?? data.length
  const effectiveTotalPages = totalPages ?? 1
  const startRow = effectiveTotal === 0 ? 0 : (page - 1) * pageSize + 1
  const endRow = Math.min(page * pageSize, effectiveTotal)

  return (
    <div className="flex w-full flex-col overflow-hidden rounded-lg border border-border bg-card shadow-xs">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2.5">
        <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0">
          {toolbarLeft}
          {selectedCount > 0 && (
            <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-1 text-[11px] font-medium text-primary whitespace-nowrap">
              {selectedCount} selected
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {toolbarRight}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm">
                <Columns3 className="size-3.5" />
                Columns
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuLabel>Toggle columns</DropdownMenuLabel>
              <DropdownMenuSeparator />
              {table
                .getAllLeafColumns()
                .filter((col) => col.getCanHide())
                .map((column) => (
                  <DropdownMenuCheckboxItem
                    key={column.id}
                    checked={column.getIsVisible()}
                    onCheckedChange={(checked) => column.toggleVisibility(Boolean(checked))}
                  >
                    <span className="capitalize">
                      {typeof column.columnDef.header === 'string'
                        ? column.columnDef.header
                        : column.id.replace(/_/g, ' ')}
                    </span>
                  </DropdownMenuCheckboxItem>
                ))}
              <DropdownMenuSeparator />
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start text-xs h-7"
                onClick={handleResetLayout}
              >
                <RotateCcw className="size-3" />
                Reset order & pinning
              </Button>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Scrollable grid area */}
      <div className={cn('relative w-full overflow-auto data-grid-scroll', maxHeightClassName)}>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent">
                {headerGroup.headers.map((header) => {
                  const isPinned = header.column.getIsPinned()
                  const canSort = header.column.getCanSort()
                  const sortState = header.column.getIsSorted()
                  const isDraggable = !isPinned && header.column.id !== 'select' && header.column.id !== 'actions'
                  const isLastStart = header.column.id === lastStartId
                  const isFirstEnd = header.column.id === firstEndId

                  return (
                    <TableHead
                      key={header.id}
                      style={getColumnPinningStyle(header.column, true)}
                      draggable={isDraggable}
                      onDragStart={() => {
                        if (isDraggable) setDraggedColumnId(header.column.id)
                      }}
                      onDragOver={(event) => {
                        if (isDraggable && draggedColumnId && draggedColumnId !== header.column.id) {
                          event.preventDefault()
                          setDragOverColumnId(header.column.id)
                        }
                      }}
                      onDragLeave={() => {
                        if (dragOverColumnId === header.column.id) {
                          setDragOverColumnId(null)
                        }
                      }}
                      onDrop={(event) => {
                        event.preventDefault()
                        if (isDraggable) handleDropColumn(header.column.id)
                      }}
                      onDragEnd={() => {
                        setDraggedColumnId(null)
                        setDragOverColumnId(null)
                      }}
                      className={cn(
                        'select-none bg-surface-header',
                        isPinned && 'bg-surface-header',
                        isLastStart && 'shadow-[4px_0_8px_-4px_rgba(15,23,42,0.12)]',
                        isFirstEnd && 'shadow-[-4px_0_8px_-4px_rgba(15,23,42,0.12)]',
                        dragOverColumnId === header.column.id && 'border-l-2 border-l-primary',
                        draggedColumnId === header.column.id && 'opacity-50',
                      )}
                    >
                      {header.isPlaceholder ? null : (
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1 min-w-0">
                            {isDraggable && (
                              <GripVertical
                                className="size-3 shrink-0 cursor-grab text-muted-foreground/60 hover:text-foreground"
                                aria-hidden="true"
                              />
                            )}
                            {canSort ? (
                              <button
                                type="button"
                                onClick={header.column.getToggleSortingHandler()}
                                className="inline-flex items-center gap-1 hover:text-foreground cursor-pointer transition-colors"
                              >
                                <span className="truncate">
                                  {flexRender(header.column.columnDef.header, header.getContext())}
                                </span>
                                {sortState === 'asc' ? (
                                  <ArrowUp className="size-3 text-primary shrink-0" />
                                ) : sortState === 'desc' ? (
                                  <ArrowDown className="size-3 text-primary shrink-0" />
                                ) : (
                                  <ArrowUpDown className="size-3 opacity-35 shrink-0" />
                                )}
                              </button>
                            ) : (
                              <span className="truncate">
                                {flexRender(header.column.columnDef.header, header.getContext())}
                              </span>
                            )}
                          </div>
                          {header.column.getCanPin() &&
                            header.column.id !== 'select' &&
                            header.column.id !== 'actions' && (
                              <button
                                type="button"
                                title={
                                  isPinned ? 'Unpin column' : 'Pin column to start'
                                }
                                onClick={(e) => {
                                  e.stopPropagation()
                                  header.column.pin(isPinned ? false : 'start')
                                }}
                                className={cn(
                                  'rounded p-0.5 transition-colors cursor-pointer shrink-0',
                                  isPinned
                                    ? 'text-primary hover:bg-primary/10'
                                    : 'text-muted-foreground/40 hover:text-foreground hover:bg-muted',
                                )}
                              >
                                <Pin className={cn('size-3', isPinned && 'fill-primary/20')} />
                              </button>
                            )}
                        </div>
                      )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>

          <TableBody>
            {isLoading ? (
              Array.from({ length: 8 }).map((_, idx) => (
                <TableRow key={`skeleton-${idx}`}>
                  {table.getVisibleLeafColumns().map((col) => (
                    <TableCell key={col.id} style={getColumnPinningStyle(col, false)}>
                      <Skeleton className="h-4 w-full max-w-[140px]" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : visibleRows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell
                  colSpan={Math.max(1, table.getVisibleLeafColumns().length)}
                  className="h-32 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              visibleRows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() ? 'selected' : undefined}
                  className={cn(row.getIsSelected() && 'bg-primary/5')}
                >
                  {row.getVisibleCells().map((cell) => {
                    const isPinned = cell.column.getIsPinned()
                    const isLastStart = cell.column.id === lastStartId
                    const isFirstEnd = cell.column.id === firstEndId
                    return (
                      <TableCell
                        key={cell.id}
                        style={getColumnPinningStyle(cell.column, false)}
                        className={cn(
                          'truncate',
                          row.getIsSelected() && 'bg-accent/50',
                          isPinned && 'bg-card group-hover:bg-muted',
                          isPinned && row.getIsSelected() && 'bg-accent',
                          isLastStart && 'shadow-[4px_0_8px_-4px_rgba(15,23,42,0.12)]',
                          isFirstEnd && 'shadow-[-4px_0_8px_-4px_rgba(15,23,42,0.12)]',
                        )}
                      >
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Footer / Pagination */}
      {onPageChange && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-3 py-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="whitespace-nowrap">
              Showing <span className="font-medium text-foreground">{startRow}</span>–
              <span className="font-medium text-foreground">{endRow}</span> of{' '}
              <span className="font-medium text-foreground">{effectiveTotal}</span>
            </span>
            {onPageSizeChange && (
              <label className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span>Rows:</span>
                <select
                  value={pageSize}
                  onChange={(e) => onPageSizeChange(Number(e.target.value))}
                  className="h-7 rounded border border-input bg-card px-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring/50"
                >
                  {[10, 20, 50, 100].map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <span className="mr-1 whitespace-nowrap">
              Page <span className="font-medium text-foreground">{page}</span> of{' '}
              <span className="font-medium text-foreground">{effectiveTotalPages}</span>
            </span>
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              aria-label="Previous page"
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="size-7"
              disabled={page >= effectiveTotalPages}
              onClick={() => onPageChange(page + 1)}
              aria-label="Next page"
            >
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
