'use client'

import React from 'react'
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Upload, UserPlus } from 'lucide-react'
import { cn } from '@/lib/utils'

// Mock Data
const MOCK_LEADS = [
  { id: 1, name: 'Roberto Silva', phone: '(11) 98877-6655', niche: 'Energia Solar', temperature: 'quente', status: 'pendente' },
  { id: 2, name: 'Ana Souza', phone: '(21) 97766-5544', niche: 'Infoprodutos', temperature: 'morno', status: 'em_atendimento' },
  { id: 3, name: 'Carlos Oliveira', phone: '(31) 96655-4433', niche: 'E-commerce', temperature: 'frio', status: 'pendente' },
  { id: 4, name: 'Juliana Costa', phone: '(41) 95544-3322', niche: 'SaaS B2B', temperature: 'quente', status: 'pendente' },
  { id: 5, name: 'Marcos Santos', phone: '(51) 94433-2211', niche: 'Imobiliário', temperature: 'morno', status: 'pendente' },
]

export default function LeadsPage() {
  return (
    <div className="p-8 space-y-8 animate-fade-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-ink-primary tracking-tight">Gestão de Leads</h1>
          <p className="text-ink-secondary mt-1">Monitore e assuma novos leads da sua operação.</p>
        </div>
        <Button className="bg-brand hover:bg-brand-dim text-bg-base font-semibold gap-2 border-none shadow-[0_0_20px_rgba(0,229,160,0.2)]">
          <Upload size={18} />
          Upload CSV
        </Button>
      </div>

      {/* Main Table Container */}
      <div className="bg-bg-surface border border-bg-border rounded-xl overflow-hidden shadow-2xl">
        <Table>
          <TableHeader className="bg-bg-raised/50">
            <TableRow className="border-bg-border hover:bg-transparent">
              <TableHead className="text-ink-secondary font-semibold py-4">Nome</TableHead>
              <TableHead className="text-ink-secondary font-semibold py-4">Telefone</TableHead>
              <TableHead className="text-ink-secondary font-semibold py-4">Nicho</TableHead>
              <TableHead className="text-ink-secondary font-semibold py-4">Temperatura</TableHead>
              <TableHead className="text-ink-secondary font-semibold py-4">Status</TableHead>
              <TableHead className="text-ink-secondary font-semibold py-4 text-right">Ação</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {MOCK_LEADS.map((lead) => (
              <TableRow key={lead.id} className="border-bg-border hover:bg-bg-raised/30 transition-colors">
                <TableCell className="font-medium text-ink-primary py-4">{lead.name}</TableCell>
                <TableCell className="text-ink-secondary font-mono">{lead.phone}</TableCell>
                <TableCell className="text-ink-secondary">{lead.niche}</TableCell>
                <TableCell className="py-4">
                  <TemperatureBadge temperature={lead.temperature as 'frio' | 'morno' | 'quente'} />
                </TableCell>
                <TableCell className="py-4">
                  <span className={cn(
                    "text-xs font-medium px-2 py-1 rounded-full",
                    lead.status === 'pendente' ? "bg-bg-overlay text-ink-secondary" : "bg-brand/10 text-brand"
                  )}>
                    {lead.status === 'pendente' ? 'Pendente' : 'Em atendimento'}
                  </span>
                </TableCell>
                <TableCell className="text-right py-4">
                  {lead.status === 'pendente' && (
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="h-8 text-xs border-brand/50 text-brand hover:bg-brand hover:text-bg-base transition-all gap-1.5"
                    >
                      <UserPlus size={14} />
                      Assumir Lead
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}

const TEMPERATURE_STYLES = {
  frio: {
    bg: 'bg-[#002B4D]', // Azul escuro
    text: 'text-[#4D9EFF]', // Azul claro
    label: 'Frio'
  },
  morno: {
    bg: 'bg-[#4D2D00]', // Laranja escuro
    text: 'text-[#FF9500]', // Laranja claro
    label: 'Morno'
  },
  quente: {
    bg: 'bg-[#4D0000]', // Vermelho escuro
    text: 'text-[#FF4D4D]', // Vermelho vibrante
    label: 'Quente'
  }
}

function TemperatureBadge({ temperature }: { temperature: 'frio' | 'morno' | 'quente' }) {
  const current = TEMPERATURE_STYLES[temperature]

  return (
    <Badge 
      className={cn(
        "px-3 py-0.5 border-none shadow-sm font-semibold tracking-wide uppercase text-[10px]",
        current.bg,
        current.text
      )}
    >
      {current.label}
    </Badge>
  )
}
