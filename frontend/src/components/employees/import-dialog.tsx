import * as React from 'react'
import { AlertCircle, CheckCircle2, FileSpreadsheet, Loader2, Upload } from 'lucide-react'
import { ApiError, api } from '@/lib/api'
import type { CSVImportReport } from '@/types/api'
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

interface ImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImported: () => Promise<void> | void
}

export function ImportDialog({ open, onOpenChange, onImported }: ImportDialogProps) {
  const [file, setFile] = React.useState<File | null>(null)
  const [isUploading, setIsUploading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [report, setReport] = React.useState<CSVImportReport | null>(null)

  React.useEffect(() => {
    if (!open) {
      setFile(null)
      setError(null)
      setReport(null)
    }
  }, [open])

  const downloadTemplate = () => {
    const template =
      'first_name,last_name,email,mobile,department,role,status,employment_type,gender,country,city,hire_date,salary,skills\n' +
      'Jordan,Lee,jordan.lee@example.com,+1-555-0144,Engineering,Software Engineer,active,full_time,non_binary,United States,Seattle,2026-12-01,118000,"Python,FastAPI,React"\n'
    const blob = new Blob([template], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'employees_template.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleImport = async () => {
    if (!file) return
    setError(null)
    setIsUploading(true)
    try {
      const result = await api.employees.importCsv(file)
      setReport(result)
      await onImported()
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'CSV import failed.')
    } finally {
      setIsUploading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Bulk Import Employees (CSV)</DialogTitle>
          <DialogDescription>
            Upload a UTF-8 CSV file. Rows are validated individually and duplicates are skipped
            with a full error report.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-md border border-border bg-muted/40 px-3 py-2 text-xs">
            <span className="flex items-center gap-2 text-muted-foreground">
              <FileSpreadsheet className="size-4 text-primary" />
              Need a sample header layout?
            </span>
            <Button variant="link" size="sm" className="h-auto p-0 text-xs" onClick={downloadTemplate}>
              Download template
            </Button>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border bg-card px-4 py-6 text-center transition-colors hover:border-primary/60 hover:bg-muted/30">
            <Upload className="size-6 text-muted-foreground" />
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-foreground">
                {file ? file.name : 'Click to choose a CSV file'}
              </p>
              <p className="text-[11px] text-muted-foreground">
                {file ? `${(file.size / 1024).toFixed(1)} KB` : 'Supports standard CSV exports'}
              </p>
            </div>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null)
                setReport(null)
                setError(null)
              }}
            />
          </label>

          {error && (
            <div className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/8 px-3 py-2 text-xs text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {report && (
            <div className="space-y-3 rounded-lg border border-border bg-muted/30 p-3 text-xs">
              <div className="flex items-center gap-2 font-medium text-foreground">
                <CheckCircle2 className="size-4 text-emerald-600" />
                Import finished
              </div>
              <div className="flex flex-wrap gap-2">
                <Badge variant="outline">Total: {report.total_rows}</Badge>
                <Badge variant="success">Imported: {report.imported_count}</Badge>
                <Badge variant={report.skipped_count > 0 ? 'warning' : 'secondary'}>
                  Skipped: {report.skipped_count}
                </Badge>
              </div>
              {report.errors.length > 0 && (
                <div className="max-h-36 overflow-y-auto rounded border border-border bg-card p-2 space-y-1">
                  {report.errors.map((err, i) => (
                    <p key={i} className="text-[11px] text-destructive">
                      <span className="font-mono font-medium">Row {err.row_number}</span>
                      {err.email ? ` (${err.email})` : ''}: {err.error}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button onClick={handleImport} disabled={!file || isUploading}>
            {isUploading && <Loader2 className="size-4 animate-spin" />}
            Upload & Import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
