'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard, Users, Zap, MessageSquare, Settings, Radio
} from 'lucide-react'
import clsx from 'clsx'

const nav = [
  { href: '/dashboard',  label: 'Dashboard',    icon: LayoutDashboard },
  { href: '/leads',      label: 'Leads',         icon: Users },
  { href: '/sdr',        label: 'Fila SDR',       icon: Zap },
  { href: '/instances',  label: 'Instâncias',    icon: Radio },
  { href: '/settings',   label: 'Clarisse',      icon: MessageSquare },
  { href: '/config',     label: 'Config',        icon: Settings },
]

export default function Sidebar() {
  const path = usePathname()
  return (
    <aside className="w-56 shrink-0 border-r border-bg-border bg-bg-surface flex flex-col h-screen sticky top-0">
      {/* Logo */}
      <div className="px-5 py-5 border-b border-bg-border">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded bg-brand flex items-center justify-center">
            <span className="text-bg-base font-mono font-medium text-sm">C</span>
          </div>
          <div>
            <p className="text-sm font-medium text-ink-primary leading-none">Clarisse</p>
            <p className="text-xs text-ink-muted font-mono">Vallor System</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = path === href || path.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-all',
                active
                  ? 'bg-brand/10 text-brand border border-brand/20'
                  : 'text-ink-secondary hover:text-ink-primary hover:bg-bg-raised'
              )}
            >
              <Icon size={15} className="shrink-0" />
              <span className="font-medium">{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Status indicator */}
      <div className="px-5 py-4 border-t border-bg-border">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-brand animate-pulse-brand" />
          <span className="text-xs font-mono text-ink-secondary">Sistema ativo</span>
        </div>
      </div>
    </aside>
  )
}
