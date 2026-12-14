import { Moon, Sun, type LucideIcon } from 'lucide-react'
import type { Theme } from '../theme/theme'
import { useTheme } from '../theme/useTheme'

const OPTIONS: { value: Theme; label: string; Icon: LucideIcon }[] = [
  { value: 'light', label: 'Light theme', Icon: Sun },
  { value: 'dark', label: 'Dark theme', Icon: Moon },
]

export function ThemeToggle() {
  const [theme, setTheme] = useTheme()

  return (
    <div
      role="group"
      aria-label="Color theme"
      className="inline-flex items-center rounded-full bg-surface p-0.5 shadow-sm ring-1 ring-ink/5 dark:ring-line"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = theme === value
        return (
          <button
            key={value}
            type="button"
            onClick={() => setTheme(value)}
            aria-pressed={active}
            aria-label={label}
            title={label}
            className={`grid size-8 place-items-center rounded-full transition-colors ${
              active ? 'bg-ink text-cream shadow-sm' : 'text-ink-soft hover:bg-cream-deep hover:text-ink'
            }`}
          >
            <Icon className="size-4" aria-hidden="true" />
          </button>
        )
      })}
    </div>
  )
}
