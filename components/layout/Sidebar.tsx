'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { LayoutDashboard, Users, Zap, Radio, MessageSquare } from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  { href: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/leads', icon: Users, label: 'Leads' },
  { href: '/sdr', icon: Zap, label: 'Fila SDR' },
  { href: '/instances', icon: Radio, label: 'Instâncias' },
  { href: '/settings', icon: MessageSquare, label: 'Clarisse' },
]

export function Sidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-[224px] h-screen flex flex-col bg-[#111113] border-r border-[#2A2A2F] shrink-0 sticky top-0">
      {/* Logo & Header */}
      <div className="p-6 flex items-center gap-3">
        <div className="w-8 h-8 rounded bg-[#00E5A0] flex items-center justify-center text-white font-bold text-lg shadow-[0_0_15px_rgba(0,229,160,0.3)]">
          C
        </div>
        <div className="flex flex-col">
          <span className="text-white font-bold tracking-wide leading-tight">Clarisse</span>
          <span className="text-[#8F8F99] text-[10px] uppercase tracking-wider font-semibold leading-tight mt-0.5">
            Vallor System
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        {NAV_ITEMS.map((item) => {
          const isActive = pathname === item.href
          const Icon = item.icon

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 border",
                isActive 
                  ? "bg-[#00E5A0]/10 text-[#00E5A0] border-[#00E5A0]/20 border-l-2 border-l-[#00E5A0]" 
                  : "border-transparent text-[#8F8F99] hover:text-white hover:bg-[#1C1C1F]"
              )}
            >
              <Icon size={18} className={cn(isActive ? "text-[#00E5A0]" : "text-[#8F8F99]")} />
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Footer */}
      <div className="p-6 border-t border-[#2A2A2F] mt-auto">
        <div className="flex items-center gap-2 text-xs font-mono text-[#8F8F99]">
          <div className="w-2 h-2 rounded-full bg-[#00E5A0] animate-pulse shadow-[0_0_8px_rgba(0,229,160,0.6)]" />
          Sistema ativo
        </div>
      </div>
    </aside>
  )
}
