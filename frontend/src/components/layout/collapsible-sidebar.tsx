import * as React from 'react'
import { NavLink, useLocation } from 'react-router'
import {
  Briefcase,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  Layers,
  Shield,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '@/contexts/auth-context'
import { cn } from '@/lib/utils'

export const MORE_SUB_ITEMS = [
  { slug: 'tabs', label: 'Multiple Tabs' },
  { slug: 'menu', label: 'Menu & Sub-Menus' },
  { slug: 'autocomplete', label: 'Autocomplete' },
  { slug: 'collapsible', label: 'Collapsible Content' },
  { slug: 'images', label: 'Images' },
  { slug: 'slider', label: 'Slider' },
  { slug: 'tooltips', label: 'Tooltips' },
  { slug: 'popups', label: 'Popups' },
  { slug: 'links', label: 'Links' },
  { slug: 'css-properties', label: 'CSS Properties' },
  { slug: 'iframes', label: 'iFrames' },
]

interface CollapsibleSidebarProps {
  collapsed: boolean
  onToggleCollapse: () => void
  onCloseMobile?: () => void
}

export function CollapsibleSidebar({
  collapsed,
  onToggleCollapse,
  onCloseMobile,
}: CollapsibleSidebarProps) {
  const { user } = useAuth()
  const location = useLocation()
  const isMoreRoute = location.pathname.startsWith('/more')
  const [moreExpanded, setMoreExpanded] = React.useState(isMoreRoute)

  React.useEffect(() => {
    if (isMoreRoute) setMoreExpanded(true)
  }, [isMoreRoute])

  const primaryItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
    { to: '/employees', label: 'Employees', icon: Users, end: false },
    { to: '/departments', label: 'Departments', icon: Building2, end: false },
    { to: '/roles', label: 'Job Roles', icon: Briefcase, end: false },
    { to: '/subscription', label: 'Subscription', icon: CreditCard, end: false },
  ]

  const initials =
    user?.full_name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'MP'

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      {/* Brand header */}
      <div
        className={cn(
          'flex h-14 items-center border-b border-sidebar-border px-3',
          collapsed ? 'justify-center' : 'justify-between gap-2',
        )}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
            <ShieldCheck className="size-4" />
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-white">
                Magnus Portal
              </p>
              <p className="truncate text-[10px] text-sidebar-foreground/60">Workforce Platform</p>
            </div>
          )}
        </div>
        {onCloseMobile ? (
          <button
            type="button"
            className="rounded p-1 text-sidebar-foreground/70 hover:text-white cursor-pointer"
            onClick={onCloseMobile}
            aria-label="Close navigation"
          >
            <X className="size-4" />
          </button>
        ) : (
          !collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="hidden lg:flex size-7 items-center justify-center rounded-md text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-white cursor-pointer"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="size-4" />
            </button>
          )
        )}
      </div>

      {/* Expand button when collapsed */}
      {collapsed && !onCloseMobile && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={onToggleCollapse}
            className="flex size-7 items-center justify-center rounded-md text-sidebar-foreground/60 hover:bg-sidebar-accent hover:text-white cursor-pointer"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto p-2.5">
        {!collapsed && (
          <p className="px-2.5 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/45">
            Core
          </p>
        )}
        {primaryItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            title={collapsed ? label : undefined}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors',
                collapsed && 'justify-center px-2',
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-xs'
                  : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-white',
              )
            }
          >
            <Icon className="size-4 shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}

        {/* More Menu collapsible */}
        <div className="pt-2">
          <button
            type="button"
            onClick={() => setMoreExpanded((prev) => !prev)}
            title={collapsed ? 'More Menu' : undefined}
            className={cn(
              'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors cursor-pointer',
              collapsed ? 'justify-center px-2' : 'justify-between',
              isMoreRoute
                ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-white',
            )}
          >
            <span className="flex items-center gap-2.5">
              <Layers className="size-4 shrink-0" />
              {!collapsed && <span>More Menu</span>}
            </span>
            {!collapsed && (
              <ChevronDown
                className={cn('size-3.5 transition-transform', moreExpanded && 'rotate-180')}
              />
            )}
          </button>

          {!collapsed && moreExpanded && (
            <div className="mt-1 space-y-0.5 border-l border-sidebar-border/80 ml-4 pl-2.5">
              {MORE_SUB_ITEMS.map((item) => (
                <NavLink
                  key={item.slug}
                  to={`/more/${item.slug}`}
                  className={({ isActive }) =>
                    cn(
                      'block rounded px-2 py-1.5 text-[11px] font-medium transition-colors',
                      isActive
                        ? 'bg-primary/25 text-white'
                        : 'text-sidebar-foreground/65 hover:bg-sidebar-accent/50 hover:text-white',
                    )
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          )}
        </div>

        {/* Admin section */}
        {user?.role === 'admin' && (
          <div className="pt-2">
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/45">
                Governance
              </p>
            )}
            <NavLink
              to="/admin"
              title={collapsed ? 'Admin Console' : undefined}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-xs font-medium transition-colors',
                  collapsed && 'justify-center px-2',
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-accent-foreground shadow-xs'
                    : 'text-sidebar-foreground/75 hover:bg-sidebar-accent/60 hover:text-white',
                )
              }
            >
              <Shield className="size-4 shrink-0" />
              {!collapsed && <span>Admin Console</span>}
            </NavLink>
          </div>
        )}
      </nav>

      {/* Footer */}
      <div className="border-t border-sidebar-border p-2.5">
        <div
          className={cn(
            'flex items-center gap-2.5 rounded-md bg-sidebar-accent/50 px-2.5 py-2',
            collapsed && 'justify-center px-1.5',
          )}
        >
          <div className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/85 text-[11px] font-semibold text-white">
            {initials}
          </div>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium text-white">{user?.full_name}</p>
              <p className="truncate text-[10px] text-sidebar-foreground/60 capitalize">
                {user?.role} account
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
