import * as React from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { AlertCircle, ArrowRight, CheckCircle2, Loader2, Shield, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/contexts/auth-context'
import { ApiError } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function AuthSplitLayout({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  return (
    <div className="grid min-h-screen w-full lg:grid-cols-[1.05fr_1fr]">
      <div className="hidden flex-col justify-between bg-sidebar p-10 text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md">
            <ShieldCheck className="size-5" />
          </div>
          <div>
            <p className="text-base font-semibold tracking-tight text-white">Magnus Portal</p>
            <p className="text-xs text-sidebar-foreground/65">Employee Management & Operations</p>
          </div>
        </div>
        <div className="max-w-md space-y-6">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white">
            Production-grade clone & upgrade of the Magnus Portal.
          </h2>
          <ul className="space-y-3 text-sm text-sidebar-foreground/85">
            {[
              'TanStack Table v9 enterprise grid with logical start/end pinning',
              'Rotating HttpOnly refresh cookies, Argon2 hashing, & RBAC',
              'Bulk CSV import/export & natural-language smart filtering',
              'All 11 interactive More Menu modules + Admin Audit Console',
            ].map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-sidebar-foreground/50">
          FastAPI · SQLAlchemy 2.1 Async · React 19.3 · Vite 8 · Tailwind v4
        </p>
      </div>

      <div className="flex items-center justify-center bg-background p-6 sm:p-10">
        <div className="w-full max-w-sm space-y-6">
          <div className="flex items-center gap-2.5 lg:hidden">
            <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShieldCheck className="size-4" />
            </div>
            <span className="text-base font-semibold">Magnus Portal</span>
          </div>
          <div className="space-y-1.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
          {children}
        </div>
      </div>
    </div>
  )
}

export function LoginPage() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = React.useState('admin@magnusportal.com')
  const [password, setPassword] = React.useState('')
  const [error, setError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  if (user) return <Navigate to="/" replace />

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate('/')
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthSplitLayout title="Sign in to workspace" subtitle="Enter your credentials to access the employee portal.">
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2.5 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="email">Work email</Label>
          <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link to="/forgot-password" className="text-[11px] font-medium text-primary hover:underline">
              Forgot password?
            </Link>
          </div>
          <Input id="password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting ? <Loader2 className="size-4 animate-spin" /> : null}
          Sign in
          <ArrowRight className="size-4" />
        </Button>
      </form>
      <div className="rounded-lg border border-border bg-muted/50 px-3 py-2.5 text-[11px] text-muted-foreground space-y-0.5">
        <p className="font-medium text-foreground">Seed accounts:</p>
        <p className="font-mono">admin@magnusportal.com / Admin@12345</p>
        <p className="font-mono">hr@magnusportal.com / HrManager@12345</p>
        <p className="font-mono">employee@magnusportal.com / Employee@12345</p>
        <p className="font-mono">training@jalaacademy.com / jobprogram</p>
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <Link to="/register" className="font-medium text-primary hover:underline">Create account</Link>
        <Link to="/admin/login" className="inline-flex items-center gap-1 hover:text-foreground">
          <Shield className="size-3" />
          Admin Login
        </Link>
      </div>
    </AuthSplitLayout>
  )
}
