import * as React from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  ImagePlus,
  Info,
  Loader2,
  Search,
  Trash2,
} from 'lucide-react'
import { MORE_SUB_ITEMS } from '@/components/layout/collapsible-sidebar'
import { ApiError, api } from '@/lib/api'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
import { cn } from '@/lib/utils'

function TabsDemo() {
  const [active, setActive] = React.useState<'plan' | 'unlearning' | 'ways'>('plan')
  const content = {
    plan: {
      title: 'Plan to Succeed',
      body: 'Break goals into concrete milestones, assign ownership, and track weekly execution metrics directly from your workspace.',
    },
    unlearning: {
      title: 'Unlearning',
      body: 'Replace outdated manual workflows with automated API checks, strict schema validation, and reusable design tokens.',
    },
    ways: {
      title: 'Ways of Unlearning',
      body: 'Adopt continuous testing, peer code review, small atomic PRs, and observable backend services across every squad.',
    },
  }[active]

  return (
    <Card>
      <CardHeader>
        <CardTitle>Multiple Tabs</CardTitle>
        <CardDescription>Keyboard-friendly tab switcher matching the Magnus portal pattern</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div role="tablist" className="flex flex-wrap gap-1 rounded-lg border border-border bg-muted/50 p-1">
          {[
            { id: 'plan', label: 'Plan to Succeed' },
            { id: 'unlearning', label: 'Unlearning' },
            { id: 'ways', label: 'Ways of Unlearning' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active === t.id}
              onClick={() => setActive(t.id as 'plan' | 'unlearning' | 'ways')}
              className={cn(
                'rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                active === t.id
                  ? 'bg-card text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div role="tabpanel" className="rounded-lg border border-border p-4 space-y-1.5">
          <h3 className="text-sm font-semibold">{content.title}</h3>
          <p className="text-xs leading-relaxed text-muted-foreground">{content.body}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function MenuDemo() {
  const [selected, setSelected] = React.useState('Testing')
  const [expanded, setExpanded] = React.useState<string | null>('Testing')
  const groups: Record<string, string[]> = {
    Testing: ['Selenium', 'Manual Testing', 'DB Testing', 'Unit Testing'],
    'JAVA': ['Adv Java', 'Core Java', 'Spring', 'Hibernate'],
    '.Net': ['C#', 'ASP.NET', 'ADO.NET', 'MVC'],
    'Data Base': ['SQL', 'PostgreSQL', 'MongoDB', 'Redis'],
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Menu & Sub-Menus</CardTitle>
        <CardDescription>Nested multi-level navigation tree with live selection feedback</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 md:grid-cols-[240px_1fr]">
        <div className="rounded-lg border border-border p-2 space-y-1">
          {Object.entries(groups).map(([group, children]) => (
            <div key={group}>
              <button
                type="button"
                onClick={() => setExpanded(expanded === group ? null : group)}
                className="flex w-full items-center justify-between rounded px-2.5 py-1.5 text-xs font-medium hover:bg-muted cursor-pointer"
              >
                <span>{group}</span>
                {expanded === group ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />}
              </button>
              {expanded === group && (
                <div className="ml-3 mt-0.5 space-y-0.5 border-l border-border pl-2">
                  {children.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => setSelected(`${group} → ${item}`)}
                      className={cn(
                        'block w-full rounded px-2 py-1 text-left text-xs cursor-pointer',
                        selected.endsWith(item)
                          ? 'bg-primary/12 text-primary font-medium'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                      )}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="flex items-center justify-center rounded-lg border border-dashed border-border p-8 text-center">
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
              You have selected
            </p>
            <p className="text-lg font-semibold text-primary">{selected}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function AutocompleteDemo() {
  const [query, setQuery] = React.useState('')
  const [scope, setScope] = React.useState<'all' | 'employees' | 'skills' | 'cities' | 'countries'>('all')
  const [chosen, setChosen] = React.useState<string | null>(null)

  const { data: items = [], isFetching } = useQuery({
    queryKey: ['more', 'autocomplete', query, scope],
    queryFn: () => api.more.autocomplete(query, scope),
  })

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Live DB Autocomplete</CardTitle>
            <CardDescription>Queries real employees, skills, cities, and countries via `/api/v1/more/autocomplete`</CardDescription>
          </div>
          <Badge variant="default">Backend-backed</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Python, Hyderabad, Aarav..."
              className="pl-8"
            />
          </div>
          <select
            value={scope}
            onChange={(e) => setScope(e.target.value as typeof scope)}
            className="h-9 rounded-md border border-input bg-card px-2.5 text-xs text-foreground"
          >
            <option value="all">All scopes</option>
            <option value="employees">Employees</option>
            <option value="skills">Skills</option>
            <option value="cities">Cities</option>
            <option value="countries">Countries</option>
          </select>
        </div>

        {chosen && (
          <p className="text-xs text-emerald-700 dark:text-emerald-300">
            Selected value: <span className="font-mono font-medium">{chosen}</span>
          </p>
        )}

        <div className="divide-y divide-border rounded-lg border border-border max-h-72 overflow-y-auto">
          {isFetching && items.length === 0 ? (
            <div className="p-4 text-xs text-muted-foreground">Searching...</div>
          ) : items.length === 0 ? (
            <div className="p-4 text-xs text-muted-foreground">No matching suggestions.</div>
          ) : (
            items.map((item, idx) => (
              <button
                key={`${item.category}-${item.value}-${idx}`}
                type="button"
                onClick={() => {
                  setChosen(item.value)
                  setQuery(item.label)
                }}
                className="flex w-full items-center justify-between gap-3 px-3.5 py-2 text-left text-xs hover:bg-muted/60 cursor-pointer"
              >
                <div>
                  <p className="font-medium text-foreground">{item.label}</p>
                  {item.subtitle && (
                    <p className="text-[11px] text-muted-foreground">{item.subtitle}</p>
                  )}
                </div>
                <Badge variant="outline" className="capitalize text-[10px]">
                  {item.category}
                </Badge>
              </button>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}

function CollapsibleDemo() {
  const [mode, setMode] = React.useState<'single' | 'multi'>('single')
  const [openIds, setOpenIds] = React.useState<string[]>(['item-1'])
  const sections = [
    { id: 'item-1', title: 'Know your goals and prioritize wisely', body: 'Align daily tasks with measurable team outcomes and cut low-leverage busywork.' },
    { id: 'item-2', title: 'Be focused and eliminate distractions', body: 'Batch communication windows and keep deep-work engineering blocks uninterrupted.' },
    { id: 'item-3', title: 'Chasing perfection can be dangerous', body: 'Ship tested vertical slices early, gather feedback, and iterate with confidence.' },
  ]

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      if (mode === 'single') return prev.includes(id) ? [] : [id]
      return prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    })
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <div>
          <CardTitle>Collapsible Content</CardTitle>
          <CardDescription>Toggle between single-expand and multi-expand accordion behavior</CardDescription>
        </div>
        <div className="flex gap-1 rounded border border-border p-0.5">
          <Button size="sm" variant={mode === 'single' ? 'default' : 'ghost'} className="h-7 text-xs" onClick={() => setMode('single')}>
            Single
          </Button>
          <Button size="sm" variant={mode === 'multi' ? 'default' : 'ghost'} className="h-7 text-xs" onClick={() => setMode('multi')}>
            Multiple
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {sections.map((s) => {
          const isOpen = openIds.includes(s.id)
          return (
            <div key={s.id} className="overflow-hidden rounded-lg border border-border">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggle(s.id)}
                className="flex w-full items-center justify-between bg-muted/40 px-4 py-2.5 text-left text-xs font-medium hover:bg-muted/70 cursor-pointer"
              >
                <span>{s.title}</span>
                <ChevronDown className={cn('size-4 transition-transform', isOpen && 'rotate-180')} />
              </button>
              {isOpen && (
                <div className="border-t border-border bg-card px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                  {s.body}
                </div>
              )}
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}

function ImagesDemo() {
  const qc = useQueryClient()
  const [file, setFile] = React.useState<File | null>(null)
  const [caption, setCaption] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)

  const imagesQuery = useQuery({ queryKey: ['more', 'images'], queryFn: api.more.images })

  const upload = useMutation({
    mutationFn: () => api.more.uploadImage(file!, caption.trim() || undefined),
    onSuccess: () => {
      setFile(null)
      setCaption('')
      setError(null)
      void qc.invalidateQueries({ queryKey: ['more', 'images'] })
    },
    onError: (err) => {
      setError(err instanceof ApiError ? err.message : 'Upload failed.')
    },
  })

  const remove = useMutation({
    mutationFn: (id: string) => api.more.deleteImage(id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['more', 'images'] })
    },
  })

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Images & Uploads</CardTitle>
            <CardDescription>Real file upload backed by storage abstraction and PostgreSQL metadata</CardDescription>
          </div>
          <Badge variant="default">Backend-backed</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] items-end rounded-lg border border-border bg-muted/30 p-3">
          <div className="space-y-1.5">
            <Label htmlFor="img-file">Image file (PNG, JPG, WEBP, GIF)</Label>
            <Input
              id="img-file"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              className="text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="img-caption">Caption</Label>
            <Input
              id="img-caption"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Optional description"
            />
          </div>
          <Button disabled={!file || upload.isPending} onClick={() => upload.mutate()}>
            {upload.isPending ? <Loader2 className="size-4 animate-spin" /> : <ImagePlus className="size-4" />}
            Upload
          </Button>
        </div>

        {error && <p className="text-xs text-destructive">{error}</p>}

        {(imagesQuery.data ?? []).length === 0 ? (
          <p className="rounded-lg border border-dashed border-border py-10 text-center text-xs text-muted-foreground">
            No images uploaded yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {(imagesQuery.data ?? []).map((img) => (
              <div key={img.id} className="overflow-hidden rounded-lg border border-border bg-card">
                <div className="aspect-video bg-muted flex items-center justify-center overflow-hidden">
                  <img src={img.url} alt={img.caption || img.filename} className="h-full w-full object-cover" />
                </div>
                <div className="flex items-center justify-between gap-2 p-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{img.caption || img.filename}</p>
                    <p className="text-[10px] text-muted-foreground">{(img.size_bytes / 1024).toFixed(1)} KB</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 text-destructive hover:text-destructive shrink-0"
                    onClick={() => remove.mutate(img.id)}
                    aria-label={`Delete ${img.filename}`}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function SliderDemo() {
  const [value, setValue] = React.useState(65)
  const [step, setStep] = React.useState(5)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Slider Controls</CardTitle>
        <CardDescription>Interactive range control with configurable step and live readout</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="space-y-2">
          <div className="flex justify-between text-xs">
            <span className="font-medium">Current Slider Value</span>
            <span className="font-mono font-semibold text-primary">{value}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            step={step}
            value={value}
            onChange={(e) => setValue(Number(e.target.value))}
            className="w-full accent-primary cursor-pointer"
          />
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${value}%` }} />
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-muted-foreground">Step size:</span>
          {[1, 5, 10, 25].map((s) => (
            <Button key={s} size="sm" variant={step === s ? 'default' : 'outline'} className="h-7" onClick={() => setStep(s)}>
              {s}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function TooltipsDemo() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tooltips & Contextual Hints</CardTitle>
        <CardDescription>Hover or focus buttons to inspect accessible tooltips</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-4 py-6">
        {[
          { label: 'Hover for info', tip: 'You have not clicked this button yet — hover tooltips stay crisp and non-blocking.' },
          { label: 'Security note', tip: 'Tokens are stored in HttpOnly, SameSite=Lax cookies.' },
          { label: 'Table tip', tip: 'Drag column headers in Employees to reorder and persist to localStorage.' },
        ].map(({ label, tip }) => (
          <div key={label} className="group relative inline-block">
            <Button variant="outline" size="sm">
              <Info className="size-3.5" />
              {label}
            </Button>
            <div
              role="tooltip"
              className="pointer-events-none invisible absolute bottom-full left-1/2 z-20 mb-2 w-56 -translate-x-1/2 rounded-md border border-border bg-popover px-3 py-2 text-[11px] text-popover-foreground shadow-lg opacity-0 transition-all group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100"
            >
              {tip}
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function PopupsDemo() {
  const [modalOpen, setModalOpen] = React.useState(false)
  const [banner, setBanner] = React.useState<string | null>(null)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Popups & Dialogs</CardTitle>
        <CardDescription>In-page modals, confirmations, and alert notices</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setModalOpen(true)}>
            Open In-Window Dialog
          </Button>
          <Button size="sm" variant="outline" onClick={() => setBanner('Alert triggered: Operation acknowledged cleanly.')}>
            Show Alert Banner
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setBanner('Confirmation accepted: Action completed.')}
          >
            Simulate Confirm
          </Button>
        </div>
        {banner && (
          <div className="flex items-center justify-between rounded-md border border-primary/30 bg-primary/8 px-3 py-2 text-xs text-foreground">
            <span>{banner}</span>
            <button type="button" onClick={() => setBanner(null)} className="text-primary underline cursor-pointer">
              Dismiss
            </button>
          </div>
        )}
        <Dialog open={modalOpen} onOpenChange={setModalOpen}>
          <DialogContent className="max-w-sm">
            <DialogHeader>
              <DialogTitle>In-Window Popup</DialogTitle>
              <DialogDescription>
                Accessible Radix Dialog popup replacing browser window.alert() popups.
              </DialogDescription>
            </DialogHeader>
            <p className="text-xs text-muted-foreground">
              Press Escape or click outside to close cleanly.
            </p>
            <DialogFooter>
              <Button size="sm" onClick={() => setModalOpen(false)}>
                Close Popup
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  )
}

function LinksDemo() {
  const links = [
    { label: 'Employees Directory (Internal)', href: '/employees', external: false, status: '200 OK' },
    { label: 'FastAPI OpenAPI Docs', href: '/docs', external: true, status: 'Local Proxy' },
    { label: 'HTTP Status 200', href: 'https://httpstat.us/200', external: true, status: '200' },
    { label: 'HTTP Status 404 (Demo)', href: 'https://httpstat.us/404', external: true, status: '404' },
    { label: 'HTTP Status 500 (Demo)', href: 'https://httpstat.us/500', external: true, status: '500' },
  ]
  return (
    <Card>
      <CardHeader>
        <CardTitle>Links & Status Codes</CardTitle>
        <CardDescription>Working internal, external, and HTTP status-code test links</CardDescription>
      </CardHeader>
      <CardContent className="divide-y divide-border p-0">
        {links.map((item) => (
          <div key={item.label} className="flex items-center justify-between px-5 py-3 text-xs">
            {item.external ? (
              <a
                href={item.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
              >
                {item.label}
                <ExternalLink className="size-3" />
              </a>
            ) : (
              <Link to={item.href} className="font-medium text-primary hover:underline">
                {item.label}
              </Link>
            )}
            <Badge variant="outline" className="font-mono text-[10px]">
              {item.status}
            </Badge>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}

function CssPropertiesDemo() {
  const [progress, setProgress] = React.useState(72)
  return (
    <Card>
      <CardHeader>
        <CardTitle>CSS Properties & Design Tokens</CardTitle>
        <CardDescription>Tailwind v4 `@theme inline` tokens, button variants, badges, and progress bars</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="flex flex-wrap gap-2">
          <Button size="sm">Primary</Button>
          <Button size="sm" variant="secondary">Secondary</Button>
          <Button size="sm" variant="outline">Outline</Button>
          <Button size="sm" variant="destructive">Destructive</Button>
          <Button size="sm" variant="ghost">Ghost</Button>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge variant="default">Default</Badge>
          <Badge variant="success">Active</Badge>
          <Badge variant="info">Onboarding</Badge>
          <Badge variant="warning">On Leave</Badge>
          <Badge variant="destructive">Inactive</Badge>
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium">Progress Bar</span>
            <div className="flex gap-1">
              {[25, 50, 72, 100].map((v) => (
                <button key={v} type="button" onClick={() => setProgress(v)} className="rounded border border-border px-1.5 py-0.5 text-[10px] hover:bg-muted cursor-pointer">
                  {v}%
                </button>
              ))}
            </div>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

function IframesDemo() {
  const srcDoc = `<!doctype html><html><body style="font-family:system-ui,sans-serif;padding:24px;background:#f8fafc;color:#0f172a;"><h2 style="margin:0 0 8px;">Sandboxed iFrame Content</h2><p style="margin:0;color:#475569;font-size:14px;">This frame is isolated with <code>sandbox="allow-scripts"</code> and rendered cleanly inside the Magnus portal shell.</p></body></html>`
  return (
    <Card>
      <CardHeader>
        <CardTitle>iFrames</CardTitle>
        <CardDescription>Sandboxed embedded preview frame demonstrating safe isolation</CardDescription>
      </CardHeader>
      <CardContent>
        <iframe
          title="Magnus Sandboxed Preview"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="h-56 w-full rounded-lg border border-border bg-card"
        />
      </CardContent>
    </Card>
  )
}

export function MoreHubPage() {
  const { module = 'tabs' } = useParams<{ module: string }>()

  const renderModule = () => {
    switch (module) {
      case 'menu':
        return <MenuDemo />
      case 'autocomplete':
        return <AutocompleteDemo />
      case 'collapsible':
        return <CollapsibleDemo />
      case 'images':
        return <ImagesDemo />
      case 'slider':
        return <SliderDemo />
      case 'tooltips':
        return <TooltipsDemo />
      case 'popups':
        return <PopupsDemo />
      case 'links':
        return <LinksDemo />
      case 'css-properties':
        return <CssPropertiesDemo />
      case 'iframes':
        return <IframesDemo />
      default:
        return <TabsDemo />
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight">More Menu Suite</h2>
        <p className="text-xs text-muted-foreground">
          All 11 interactive Magnus modules — with Autocomplete and Images wired to live FastAPI endpoints.
        </p>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {MORE_SUB_ITEMS.map((item) => (
          <Link
            key={item.slug}
            to={`/more/${item.slug}`}
            className={cn(
              'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors',
              module === item.slug
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground',
            )}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {renderModule()}
    </div>
  )
}
