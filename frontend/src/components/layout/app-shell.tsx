import * as React from 'react'
import { Outlet, useLocation } from 'react-router'
import { CollapsibleSidebar } from '@/components/layout/collapsible-sidebar'
import { Topbar } from '@/components/layout/topbar'
import { cn } from '@/lib/utils'

export function AppShell() {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [collapsed, setCollapsed] = React.useState(() => {
    if (typeof window === 'undefined') return false
    return window.localStorage.getItem('magnus:sidebar-collapsed') === 'true'
  })

  React.useEffect(() => {
    window.localStorage.setItem('magnus:sidebar-collapsed', String(collapsed))
  }, [collapsed])

  React.useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  return (
    <div className="flex min-h-screen w-full bg-background">
      <aside
        className={cn(
          'hidden shrink-0 border-r border-sidebar-border lg:block sticky top-0 h-screen transition-[width] duration-200',
          collapsed ? 'w-16' : 'w-60',
        )}
      >
        <CollapsibleSidebar
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
        />
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full shadow-2xl">
            <CollapsibleSidebar
              collapsed={false}
              onToggleCollapse={() => {}}
              onCloseMobile={() => setMobileOpen(false)}
            />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobileMenu={() => setMobileOpen(true)} />
        <main className="flex-1 w-full min-w-0 p-4 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
