import * as React from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { AlertCircle, Loader2, Shield } from 'lucide-react'
import { AuthSplitLayout } from '@/features/auth/login-page'
import { useAuth } from '@/contexts/auth-context'
import { ApiError } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function AdminLoginPage() {
  const { user, adminLogin } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = React.useState('admin@magnusportal.com')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  if (user?.role === 'admin') return <Navigate to="/admin" replace />

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await adminLogin(email.trim(), password)
      navigate('/admin')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Admin authentication failed.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthSplitLayout
      title="Administrator Sign In"
      subtitle="Restricted portal for system administrators. Non-admin accounts are rejected."
    >
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2.5 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="admin-email">Admin email</Label>
          <Input id="admin-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="admin-password">Password</Label>
          <Input id="admin-password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : <Shield className="size-4" />}
          Sign in as Admin
        </Button>
      </form>
      <p className="text-center text-xs text-muted-foreground">
        <Link to="/login" className="font-medium text-primary hover:underline">
          Back to standard login
        </Link>
      </p>
    </AuthSplitLayout>
  )
}
