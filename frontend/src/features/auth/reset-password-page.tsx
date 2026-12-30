import * as React from 'react'
import { Link, useSearchParams } from 'react-router'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { AuthSplitLayout } from '@/features/auth/login-page'
import { ApiError, api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const [token, setToken] = React.useState(params.get('token') ?? '')
  const [password, setPassword] = React.useState('')
  const [done, setDone] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setIsSubmitting(true)
    try {
      await api.auth.resetPassword(token.trim(), password)
      setDone(true)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reset password.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthSplitLayout title="Reset password" subtitle="Enter your reset token and choose a new password.">
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2.5 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {done ? (
        <div className="space-y-4">
          <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <span>Password updated! All existing sessions have been revoked.</span>
          </div>
          <Button asChild className="w-full">
            <Link to="/login">Sign in with new password</Link>
          </Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="rp-token">Reset token</Label>
            <Input id="rp-token" required value={token} onChange={(e) => setToken(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="rp-pass">New password</Label>
            <Input id="rp-pass" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Minimum 8 characters" />
          </div>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting && <Loader2 className="size-4 animate-spin" />}
            Reset password
          </Button>
        </form>
      )}
    </AuthSplitLayout>
  )
}
