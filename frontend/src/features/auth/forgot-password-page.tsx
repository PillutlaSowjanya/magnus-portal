import * as React from 'react'
import { Link } from 'react-router'
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { AuthSplitLayout } from '@/features/auth/login-page'
import { ApiError, api } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function ForgotPasswordPage() {
  const [email, setEmail] = React.useState('')
  const [message, setMessage] = React.useState<string | null>(null)
  const [devToken, setDevToken] = React.useState<string | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setMessage(null)
    setDevToken(null)
    setIsSubmitting(true)
    try {
      const resp = await api.auth.forgotPassword(email.trim())
      setMessage(resp.message)
      setDevToken(resp.dev_reset_token)
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to submit request.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthSplitLayout title="Forgot password" subtitle="Request a password reset token for your portal account.">
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/8 px-3 py-2.5 text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {message && (
        <div className="space-y-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
          <div className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
            <span>{message}</span>
          </div>
          {devToken && (
            <div className="space-y-1 pt-1">
              <p className="text-[10px] font-semibold uppercase">Dev reset token:</p>
              <code className="block break-all rounded bg-background px-2 py-1 text-[10px] text-foreground">
                {devToken}
              </code>
              <Link
                to={`/reset-password?token=${encodeURIComponent(devToken)}`}
                className="inline-block font-medium text-primary underline"
              >
                Continue to reset password →
              </Link>
            </div>
          )}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="fp-email">Account email</Label>
          <Input id="fp-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <Button type="submit" className="w-full" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          Send reset link
        </Button>
      </form>
      <p className="text-center text-xs text-muted-foreground">
        <Link to="/login" className="font-medium text-primary hover:underline">
          Back to sign in
        </Link>
      </p>
    </AuthSplitLayout>
  )
}
