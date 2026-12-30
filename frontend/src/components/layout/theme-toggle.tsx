import * as React from 'react'
import { Moon, Sun } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function ThemeToggle() {
  const [isDark, setIsDark] = React.useState(() => {
    if (typeof window === 'undefined') return false
    return window.localStorage.getItem('magnus:theme') === 'dark'
  })

  React.useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    window.localStorage.setItem('magnus:theme', isDark ? 'dark' : 'light')
  }, [isDark])

  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setIsDark((prev) => !prev)}
      aria-label="Toggle color theme"
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </Button>
  )
}
