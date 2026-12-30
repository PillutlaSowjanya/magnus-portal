import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check, CheckCircle2, CreditCard, Loader2, Sparkles } from 'lucide-react'
import { api } from '@/lib/api'
import { formatCurrency } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function SubscriptionPage() {
  const qc = useQueryClient()
  const plansQuery = useQuery({ queryKey: ['subscriptions', 'plans'], queryFn: api.subscriptions.plans })
  const currentQuery = useQuery({
    queryKey: ['subscriptions', 'current'],
    queryFn: api.subscriptions.current,
  })

  const changePlan = useMutation({
    mutationFn: (code: string) => api.subscriptions.change(code),
    onSuccess: (updated) => {
      qc.setQueryData(['subscriptions', 'current'], updated)
    },
  })

  if (plansQuery.isLoading || currentQuery.isLoading) {
    return (
      <div className="grid gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-80 rounded-lg" />
        ))}
      </div>
    )
  }

  const current = currentQuery.data
  const plans = plansQuery.data ?? []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">Subscription & Entitlements</h2>
          <p className="text-xs text-muted-foreground">
            Mock SaaS billing plans demonstrating real server-side entitlement state.
          </p>
        </div>
        {current && (
          <Badge variant="default" className="gap-1.5 px-3 py-1">
            <CreditCard className="size-3.5" />
            Active: {current.plan.name} · {current.current_employee_count} / {current.plan.max_employees} seats
          </Badge>
        )}
      </div>

      {current && (
        <Card>
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5 text-xs">
            <div className="space-y-1">
              <p className="font-semibold text-foreground">Current Entitlements</p>
              <p className="text-muted-foreground">
                Remaining employee seats:{' '}
                <span className="font-medium text-foreground tabular-nums">
                  {current.remaining_employee_seats}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant={current.plan.csv_import_enabled ? 'success' : 'secondary'}>
                CSV Import: {current.plan.csv_import_enabled ? 'Enabled' : 'Upgrade Required'}
              </Badge>
              <Badge variant={current.plan.nlp_search_enabled ? 'success' : 'secondary'}>
                NLP Search: {current.plan.nlp_search_enabled ? 'Enabled' : 'Upgrade Required'}
              </Badge>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const isActive = current?.plan.code === plan.code
          return (
            <Card
              key={plan.id}
              className={isActive ? 'border-primary ring-1 ring-primary/30' : ''}
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-1.5">
                    {plan.code === 'enterprise' && <Sparkles className="size-4 text-primary" />}
                    {plan.name}
                  </CardTitle>
                  {isActive && <Badge variant="success">Current</Badge>}
                </div>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div>
                  <span className="text-3xl font-semibold tracking-tight tabular-nums">
                    {formatCurrency(plan.monthly_price)}
                  </span>
                  <span className="text-xs text-muted-foreground"> / month (mock)</span>
                </div>
                <ul className="space-y-2 text-xs">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <Check className="size-3.5 text-emerald-600 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
                <Button
                  className="w-full"
                  variant={isActive ? 'outline' : 'default'}
                  disabled={isActive || changePlan.isPending}
                  onClick={() => changePlan.mutate(plan.code)}
                >
                  {changePlan.isPending && changePlan.variables === plan.code ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : isActive ? (
                    <>
                      <CheckCircle2 className="size-4" />
                      Active Plan
                    </>
                  ) : (
                    `Switch to ${plan.name}`
                  )}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
