import * as React from 'react'
import { useLocation, useNavigate } from 'react-router'
import { LogOut, Menu } from 'lucide-react'
import { ThemeToggle } from '@/components/layout/theme-toggle'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/contexts/auth-context'

export function Topbar({ onOpenMobileMenu }: { onOpenMobileMenu: () => void }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const breadcrumb = React.useMemo(() => {
    const p = location.pathname
    if (p === '/') return 'Dashboard'
    if (p.startsWith('/employees/')) return 'Employees / Profile'
    if (p.startsWith('/employees')) return 'Employees'
    if (p.startsWith('/departments')) return 'Departments'
    if (p.startsWith('/roles')) return 'Job Roles'
    if (p.startsWith('/more/')) return `More Menu / ${p.split('/')[2]?.replace(/-/g, ' ')}`
    if (p.startsWith('/more')) return 'More Menu'
    if (p.startsWith('/subscription')) return 'Subscription & Plans'
    if (p.startsWith('/admin')) return 'Admin Console'
    return 'Portal'
  }, [location.pathname])

  const initials =
    user?.full_name
      .split(' ')
      .map((part) => part[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'MP'

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-4 border-b border-border bg-card/95 px-4 backdrop-blur-sm lg:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Open menu"
        >
          <Menu className="size-4" />
        </Button>
        <div className="flex items-center gap-2 text-xs text-muted-foreground min-w-0">
          <span className="hidden sm:inline">Magnus</span>
          <span className="hidden sm:inline">/</span>
          <h1 className="truncate text-sm font-semibold text-foreground capitalize">
            {breadcrumb}
          </h1>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="sm" className="gap-2">
              <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
                {initials}
              </span>
              <span className="hidden sm:inline max-w-[140px] truncate">{user?.full_name}</span>
              <Badge variant="secondary" className="hidden md:inline-flex uppercase text-[10px] px-1.5">
                {user?.role}
              </Badge>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-foreground">{user?.full_name}</span>
                <span className="text-[11px] text-muted-foreground truncate">{user?.email}</span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate('/subscription')}>
              Subscription & Plans
            </DropdownMenuItem>
            {user?.role === 'admin' && (
              <DropdownMenuItem onClick={() => navigate('/admin')}>Admin Console</DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-destructive focus:text-destructive"
            >
              <LogOut className="size-3.5" />
              Sign out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
