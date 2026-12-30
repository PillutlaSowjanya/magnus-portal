import { Link, Outlet } from 'react-router'
import { ShieldAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { useAuth } from '@/contexts/auth-context'
import type { UserRole } from '@/types/api'

export function RoleRoute({ allowed }: { allowed: UserRole[] }) {
  const { user } = useAuth()
  if (!user || !allowed.includes(user.role)) {
    return (
      <Card className="mx-auto mt-12 max-w-md">
        <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="size-6" />
          </div>
          <h2 className="text-base font-semibold">Access Restricted</h2>
          <p className="text-xs text-muted-foreground">
            This section requires {allowed.join(' or ')} privileges. You are signed in as{' '}
            <span className="font-medium text-foreground">{user?.role}</span>.
          </p>
          <Button asChild variant="outline" size="sm">
            <Link to="/">Return to Dashboard</Link>
          </Button>
        </CardContent>
      </Card>
    )
  }
  return <Outlet />
}
